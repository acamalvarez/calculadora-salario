import { ARL_RISK_RATES, SMMLV_2026 } from './legalRules.js';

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
  smmlv,
  exonerated,
  is2027Reform,
  diasCotizados,
}) {
  const eps = 1e-6;

  if (is2027Reform) {
    if (!exonerated) {
      return {
        appliesExoneration: false,
        exonerationMode: 'none',
        employerExcessIbc: 0,
        saludEmpleador: ibc * EMPLOYER_STANDARD_RATES.salud,
        sena: ibc * EMPLOYER_STANDARD_RATES.sena,
        icbf: ibc * EMPLOYER_STANDARD_RATES.icbf,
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
    return {
      appliesExoneration: false,
      exonerationMode: 'marginal_2027',
      employerExcessIbc,
      saludEmpleador: employerExcessIbc * EMPLOYER_2027_MARGINAL_RATES.salud,
      sena: employerExcessIbc * EMPLOYER_2027_MARGINAL_RATES.sena,
      icbf: employerExcessIbc * EMPLOYER_2027_MARGINAL_RATES.icbf,
    };
  }

  const appliesExoneration = Boolean(exonerated) && monthlyIbc < 10 * smmlv;
  return {
    appliesExoneration,
    exonerationMode: appliesExoneration ? 'full' : 'none',
    employerExcessIbc: 0,
    saludEmpleador: appliesExoneration ? 0 : ibc * EMPLOYER_STANDARD_RATES.salud,
    sena: appliesExoneration ? 0 : ibc * EMPLOYER_STANDARD_RATES.sena,
    icbf: appliesExoneration ? 0 : ibc * EMPLOYER_STANDARD_RATES.icbf,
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
  const smmlv = payroll.smmlv || SMMLV_2026;
  const monthlyIbc = payroll.monthlyEquivalentIbc || 0;
  const is2027Reform = Boolean(payroll.is2027HealthReform);

  // Prestaciones sociales (CST Arts. 192, 249, 306)
  // Vacaciones excluyen horas extras, dominicales/festivos y auxilio de transporte (CST Art. 192)
  const baseVacaciones = Math.max(
    0,
    (payroll.pagoDias || 0) +
      (payroll.pagoVacaciones || 0) +
      (payroll.pagoPorTipoHora?.recargo_nocturno || 0)
  );
  const prima = totalDevengado / 12;
  const cesantias = totalDevengado / 12;
  const interesesCesantias = cesantias * 0.12;
  const vacaciones = baseVacaciones / 24;
  const totalPrestaciones = prima + cesantias + interesesCesantias + vacaciones;

  const diasCotizados = payroll.diasCotizados ?? payroll.diasPeriodo ?? payroll.diasQuincena ?? 30;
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
    smmlv,
    exonerated,
    is2027Reform,
    diasCotizados,
  });

  const pensionEmpleador = ibc * EMPLOYER_FIXED_RATES.pension;
  const arl = ibc * arlRate;
  const caja = ibc * EMPLOYER_FIXED_RATES.caja;
  const totalAportesEmpleador = saludEmpleador + pensionEmpleador + arl + caja + sena + icbf;

  const costoTotalEmpresa = totalDevengado + totalAportesEmpleador + totalPrestaciones;

  return {
    arlRiskClass: safeRisk,
    arlRate,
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
    costoTotalEmpresa,
  };
}
