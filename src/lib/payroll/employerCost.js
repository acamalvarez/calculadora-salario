import { ARL_RISK_RATES, getLegalValuesForDate } from './legalRules.js';

const EMPLOYER_STANDARD_RATES = { salud: 0.085, sena: 0.02, icbf: 0.03 };
const EMPLOYER_2027_MARGINAL_RATES = { salud: 0.15, sena: 0.03, icbf: 0.05 };
const EMPLOYER_FIXED_RATES = { pension: 0.12, caja: 0.04 };

// Aportes empleador (Art. 114-1 E.T.):
// Hasta 2026: exonerado si IBC mensual < 10 SMMLV; si no, 8,5% salud, 2% SENA, 3% ICBF sobre todo el IBC.
// Desde 2027 (Ley de Rescate Económico Art. 23): exonerado hasta 3 SMMLV; sobre el exceso
// aplica tarifa marginal de 15% salud, 3% SENA y 5% ICBF (no exonerados siguen con 8,5%/2%/3% pleno).
function calculateEmployerExonerableContributions({
  ibc,
  monthlyIbc,
  parafiscalesIbc = ibc,
  smmlv,
  exonerated,
  is2027Reform,
  diasCotizados,
  diasParafiscales = diasCotizados,
}) {
  const eps = 1e-6;

  if (is2027Reform) {
    if (!exonerated) {
      return {
        appliesExoneration: false,
        exonerationMode: 'none',
        employerExcessIbc: 0,
        saludEmpleador: ibc * EMPLOYER_STANDARD_RATES.salud,
        sena: parafiscalesIbc * EMPLOYER_STANDARD_RATES.sena,
        icbf: parafiscalesIbc * EMPLOYER_STANDARD_RATES.icbf,
      };
    }

    if (monthlyIbc <= 3 * smmlv + eps) {
      return {
        appliesExoneration: true,
        exonerationMode: 'full',
        employerExcessIbc: 0,
        saludEmpleador: 0,
        sena: 0,
        icbf: 0,
      };
    }

    const thresholdPeriod = diasCotizados > 0 ? ((3 * smmlv) / 30) * diasCotizados : 0;
    const employerExcessIbc = Math.max(0, ibc - thresholdPeriod);
    const thresholdParaPeriod =
      diasParafiscales > 0 ? ((3 * smmlv) / 30) * diasParafiscales : 0;
    const parafiscalExcessIbc = Math.max(0, parafiscalesIbc - thresholdParaPeriod);
    return {
      appliesExoneration: false,
      exonerationMode: 'marginal_2027',
      employerExcessIbc,
      saludEmpleador: employerExcessIbc * EMPLOYER_2027_MARGINAL_RATES.salud,
      sena: parafiscalExcessIbc * EMPLOYER_2027_MARGINAL_RATES.sena,
      icbf: parafiscalExcessIbc * EMPLOYER_2027_MARGINAL_RATES.icbf,
    };
  }

  const appliesExoneration = Boolean(exonerated) && monthlyIbc < 10 * smmlv;
  return {
    appliesExoneration,
    exonerationMode: appliesExoneration ? 'full' : 'none',
    employerExcessIbc: 0,
    saludEmpleador: appliesExoneration ? 0 : ibc * EMPLOYER_STANDARD_RATES.salud,
    sena: appliesExoneration ? 0 : parafiscalesIbc * EMPLOYER_STANDARD_RATES.sena,
    icbf: appliesExoneration ? 0 : parafiscalesIbc * EMPLOYER_STANDARD_RATES.icbf,
  };
}

// Provisión de prestaciones sociales y costo total empleador (CST + Art. 114-1 E.T.)
export function calculateBenefitsAndEmployerCost(
  payroll,
  { arlRiskClass = 1, exonerated = true } = {}
) {
  const safeRisk = ARL_RISK_RATES[arlRiskClass] ? arlRiskClass : 1;
  const arlRate = ARL_RISK_RATES[safeRisk].rate;
  const ibc = Math.max(0, payroll.ibc || 0);
  const totalDevengado = Math.max(0, payroll.totalDevengado || 0);
  const smmlv = payroll.smmlv || getLegalValuesForDate().smmlv;
  const monthlyIbc = payroll.monthlyEquivalentIbc || 0;
  const is2027Reform = Boolean(payroll.is2027HealthReform);

  const nov = payroll.novedades || {};
  const diasIncapEps = Math.max(0, Math.floor(Number(nov.incapacidadEps) || 0));
  const diasIncapArl = Math.max(0, Math.floor(Number(nov.incapacidadArl) || 0));
  const diasVacaciones = Math.max(0, Math.floor(Number(nov.vacaciones) || 0));
  const pagoIncapEps = Math.max(0, payroll.pagoIncapEps || 0);
  const pagoIncapArl = Math.max(0, payroll.pagoIncapArl || 0);
  const pagoVacaciones = Math.max(0, payroll.pagoVacaciones || 0);
  const salaryDay = Math.max(0, payroll.salaryDay || 0);

  // Prestaciones sociales (CST Arts. 51, 186, 192, 249, 306)
  // La incapacidad no suspende el contrato: prima, cesantías y vacaciones se causan sobre el salario ordinario, no sobre el 66,67% ni $0.
  // Vacaciones excluyen horas extras, dominicales/festivos y auxilio de transporte (CST Art. 192).
  const ajusteSalarialIncapacidad =
    diasIncapEps > 0 ? Math.max(0, salaryDay * diasIncapEps - pagoIncapEps) : 0;
  const basePrestaciones = totalDevengado + ajusteSalarialIncapacidad;
  const baseVacaciones = Math.max(
    0,
    (payroll.pagoDias || 0) +
      (payroll.pagoDescansoDominical || 0) +
      pagoVacaciones +
      salaryDay * (diasIncapEps + diasIncapArl) +
      (payroll.pagoPorTipoHora?.recargo_nocturno || 0)
  );
  const prima = basePrestaciones / 12;
  const cesantias = basePrestaciones / 12;
  const interesesCesantias = cesantias * 0.12;
  const vacaciones = baseVacaciones / 24;
  const totalPrestaciones = prima + cesantias + interesesCesantias + vacaciones;

  // Reembolso de incapacidades (Decreto 2943 de 2013 y Ley 776 de 2002 Art. 3):
  // Empleador asume días 1–2 de EPS; EPS reembolsa desde el día 3 y ARL asume 100% de incapacidad laboral.
  const diasEpsReembolsables = Math.max(0, diasIncapEps - 2);
  const reembolsoEps =
    diasIncapEps > 0 ? (pagoIncapEps / diasIncapEps) * diasEpsReembolsables : 0;
  const reembolsoArl = pagoIncapArl;
  const reembolsoIncapacidades = reembolsoEps + reembolsoArl;
  const devengadoCargoEmpleador = Math.max(0, totalDevengado - reembolsoIncapacidades);

  if (payroll.contractType === 'por_dias') {
    const ratio = Number.isFinite(payroll.periodPilaRatio) ? payroll.periodPilaRatio : 1;
    const monthlyPila = payroll.monthlyPila;

    if (payroll.socialSecurityScheme === 'none' || !monthlyPila) {
      return {
        arlRiskClass: safeRisk,
        arlRate,
        arlIbc: 0,
        parafiscalesIbc: 0,
        reembolsoIncapacidades: 0,
        devengadoCargoEmpleador: totalDevengado,
        appliesExoneration: true,
        exonerationMode: 'cotizante51',
        exonerationThresholdSmmlv: is2027Reform ? 3 : 10,
        employerExcessIbc: 0,
        is2027HealthReform: is2027Reform,
        prestaciones: {
          prima,
          cesantias,
          interesesCesantias,
          vacaciones,
          total: totalPrestaciones,
        },
        aportesEmpleador: {
          salud: 0,
          pension: 0,
          arl: 0,
          caja: 0,
          sena: 0,
          icbf: 0,
          total: 0,
        },
        pilaMensual: null,
        costoTotalEmpresa: totalDevengado + totalPrestaciones,
      };
    }

    if (payroll.socialSecurityScheme === 'cotizante51') {
      const mPension = monthlyPila.ibc * EMPLOYER_FIXED_RATES.pension;
      const mCaja = monthlyPila.ibc * EMPLOYER_FIXED_RATES.caja;
      // ARL del Cotizante 51 siempre se cotiza sobre 30 días y 1 SMMLV completo (Decreto 1072/2015 Art. 2.2.1.6.4.5)
      const mArl = monthlyPila.arlIbc * arlRate;
      const mTotal = mPension + mCaja + mArl;

      const saludEmpleador = 0;
      const pensionEmpleador = mPension * ratio;
      const arl = mArl * ratio;
      const caja = mCaja * ratio;
      const sena = 0;
      const icbf = 0;
      const totalAportesEmpleador = mTotal * ratio;

      return {
        arlRiskClass: safeRisk,
        arlRate,
        arlIbc: monthlyPila.arlIbc * ratio,
        parafiscalesIbc: monthlyPila.ibc * ratio,
        reembolsoIncapacidades: 0,
        devengadoCargoEmpleador: totalDevengado,
        appliesExoneration: true,
        exonerationMode: 'cotizante51',
        exonerationThresholdSmmlv: is2027Reform ? 3 : 10,
        employerExcessIbc: 0,
        is2027HealthReform: is2027Reform,
        prestaciones: {
          prima,
          cesantias,
          interesesCesantias,
          vacaciones,
          total: totalPrestaciones,
        },
        aportesEmpleador: {
          salud: saludEmpleador,
          pension: pensionEmpleador,
          arl,
          caja,
          sena,
          icbf,
          total: totalAportesEmpleador,
        },
        pilaMensual: {
          ibc: monthlyPila.ibc,
          arlIbc: monthlyPila.arlIbc,
          empleador: {
            salud: 0,
            pension: mPension,
            arl: mArl,
            caja: mCaja,
            sena: 0,
            icbf: 0,
            total: mTotal,
          },
          empleado: {
            salud: monthlyPila.salud,
            pension: monthlyPila.pension,
            fsp: monthlyPila.fsp,
            total: monthlyPila.totalDeducciones,
          },
          totalPila: mTotal + monthlyPila.totalDeducciones,
        },
        costoTotalEmpresa: totalDevengado + totalAportesEmpleador + totalPrestaciones,
      };
    }

    // Fallback: Régimen Contributivo (mensualizado con piso de 1 SMMLV)
    const {
      appliesExoneration,
      exonerationMode,
      employerExcessIbc,
      saludEmpleador: mSalud,
      sena: mSena,
      icbf: mIcbf,
    } = calculateEmployerExonerableContributions({
      ibc: monthlyPila.ibc,
      monthlyIbc: monthlyPila.ibc,
      parafiscalesIbc: monthlyPila.ibc,
      smmlv,
      exonerated,
      is2027Reform,
      diasCotizados: 30,
      diasParafiscales: 30,
    });
    const mPension = monthlyPila.ibc * EMPLOYER_FIXED_RATES.pension;
    const mArl = monthlyPila.arlIbc * arlRate;
    const mCaja = monthlyPila.ibc * EMPLOYER_FIXED_RATES.caja;
    const mTotal = mSalud + mPension + mArl + mCaja + mSena + mIcbf;
    const totalAportesEmpleador = mTotal * ratio;

    return {
      arlRiskClass: safeRisk,
      arlRate,
      arlIbc: monthlyPila.arlIbc * ratio,
      parafiscalesIbc: monthlyPila.ibc * ratio,
      reembolsoIncapacidades: 0,
      devengadoCargoEmpleador: totalDevengado,
      appliesExoneration,
      exonerationMode,
      exonerationThresholdSmmlv: is2027Reform ? 3 : 10,
      employerExcessIbc: employerExcessIbc * ratio,
      is2027HealthReform: is2027Reform,
      prestaciones: {
        prima,
        cesantias,
        interesesCesantias,
        vacaciones,
        total: totalPrestaciones,
      },
      aportesEmpleador: {
        salud: mSalud * ratio,
        pension: mPension * ratio,
        arl: mArl * ratio,
        caja: mCaja * ratio,
        sena: mSena * ratio,
        icbf: mIcbf * ratio,
        total: totalAportesEmpleador,
      },
      pilaMensual: {
        ibc: monthlyPila.ibc,
        arlIbc: monthlyPila.arlIbc,
        empleador: {
          salud: mSalud,
          pension: mPension,
          arl: mArl,
          caja: mCaja,
          sena: mSena,
          icbf: mIcbf,
          total: mTotal,
        },
        empleado: {
          salud: monthlyPila.salud,
          pension: monthlyPila.pension,
          fsp: monthlyPila.fsp,
          total: monthlyPila.totalDeducciones,
        },
        totalPila: mTotal + monthlyPila.totalDeducciones,
      },
      costoTotalEmpresa: totalDevengado + totalAportesEmpleador + totalPrestaciones,
    };
  }

  const diasCotizados = payroll.diasCotizados ?? payroll.diasPeriodo ?? payroll.diasQuincena ?? 30;
  const rawBaseSalarial =
    payroll.baseSalarial !== undefined ? Math.max(0, payroll.baseSalarial) : ibc;
  const hasIncapacidad =
    diasIncapEps > 0 || diasIncapArl > 0 || pagoIncapEps > 0 || pagoIncapArl > 0;
  const hasVacaciones = diasVacaciones > 0 || pagoVacaciones > 0;

  // Parafiscales (CCF, SENA, ICBF): incluyen vacaciones (Ley 21/1982 Art. 17) pero excluyen incapacidades
  const diasParafiscales = hasIncapacidad
    ? Math.max(0, diasCotizados - diasIncapEps - diasIncapArl)
    : diasCotizados;
  let parafiscalesIbc = ibc;
  if (hasIncapacidad) {
    if (diasParafiscales <= 0) {
      parafiscalesIbc = 0;
    } else {
      const rawParaBase = Math.max(0, rawBaseSalarial - pagoIncapEps - pagoIncapArl);
      const minParaIbc = rawParaBase > 0 ? (smmlv / 30) * diasParafiscales : 0;
      const maxParaIbc = ((25 * smmlv) / 30) * diasParafiscales;
      parafiscalesIbc = Math.min(maxParaIbc, Math.max(rawParaBase, minParaIbc));
    }
  }

  // ARL: no se cotiza sobre días de incapacidad ni sobre días de vacaciones (Decreto 1072/2015)
  const diasActivosArl =
    hasIncapacidad || hasVacaciones
      ? Math.max(0, diasCotizados - diasIncapEps - diasIncapArl - diasVacaciones)
      : diasCotizados;
  let arlIbc = ibc;
  if (hasIncapacidad || hasVacaciones) {
    if (diasActivosArl <= 0) {
      arlIbc = 0;
    } else {
      const rawArlBase = Math.max(
        0,
        rawBaseSalarial - pagoIncapEps - pagoIncapArl - pagoVacaciones
      );
      const minArlIbc = rawArlBase > 0 ? (smmlv / 30) * diasActivosArl : 0;
      const maxArlIbc = ((25 * smmlv) / 30) * diasActivosArl;
      arlIbc = Math.min(maxArlIbc, Math.max(rawArlBase, minArlIbc));
    }
  }

  const {
    appliesExoneration,
    exonerationMode,
    employerExcessIbc,
    saludEmpleador,
    sena,
    icbf,
  } = calculateEmployerExonerableContributions({
    ibc,
    monthlyIbc,
    parafiscalesIbc,
    smmlv,
    exonerated,
    is2027Reform,
    diasCotizados,
    diasParafiscales,
  });

  const pensionEmpleador = ibc * EMPLOYER_FIXED_RATES.pension;
  const arl = arlIbc * arlRate;
  const caja = parafiscalesIbc * EMPLOYER_FIXED_RATES.caja;
  const totalAportesEmpleador = saludEmpleador + pensionEmpleador + arl + caja + sena + icbf;

  const costoTotalEmpresa = devengadoCargoEmpleador + totalAportesEmpleador + totalPrestaciones;

  return {
    arlRiskClass: safeRisk,
    arlRate,
    arlIbc,
    parafiscalesIbc,
    reembolsoIncapacidades,
    devengadoCargoEmpleador,
    appliesExoneration,
    exonerationMode,
    exonerationThresholdSmmlv: is2027Reform ? 3 : 10,
    employerExcessIbc,
    is2027HealthReform: is2027Reform,
    prestaciones: {
      prima,
      cesantias,
      interesesCesantias,
      vacaciones,
      total: totalPrestaciones,
    },
    aportesEmpleador: {
      salud: saludEmpleador,
      pension: pensionEmpleador,
      arl,
      caja,
      sena,
      icbf,
      total: totalAportesEmpleador,
    },
    pilaMensual: null,
    costoTotalEmpresa,
  };
}
