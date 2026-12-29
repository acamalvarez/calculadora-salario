import {
  convertInputDate,
  esDiaDescansoObligatorio,
  getIsoWeekKey,
  normalizeRestDayOfWeek,
} from './calendar.js';
import {
  getCostHours,
  getEmployeeHealthRate,
  getFspRate,
  getHorasMensuales,
  getHorasOrdinariasDia,
  getHorasSemanales,
  getLegalValuesForDate,
  getNightStartHour,
  getRecargoDominical,
  is2027HealthReformActive,
} from './legalRules.js';
import { PERIOD_META, buildPeriodDates, getDiasPeriodo, normalizePeriodType } from './periods.js';
import {
  MANUAL_HOUR_KEYS,
  SLOT_HOURS,
  classifySlots,
  formatHours,
  getElapsedHours,
  isOvertimeType,
  listWorkedSlots,
  normalizeHalfHour,
  normalizeInputMode,
  parseManualHourValue,
  roundToHalf,
} from './shifts.js';

function createEmptyHoursMap() {
  return {
    ordinaria: 0,
    extra_diurna: 0,
    recargo_nocturno: 0,
    extra_nocturna: 0,
    dominical_diurna: 0,
    extra_dominical_diurna: 0,
    dominical_nocturna: 0,
    extra_dominical_nocturna: 0,
  };
}

function resolveDayElapsedHours(item, startHour, lunchHours) {
  const hasEndHour = item.endHour !== undefined && item.endHour !== null && item.endHour !== '';
  if (hasEndHour) {
    return getElapsedHours(startHour, item.endHour);
  }
  const parsedNumHours = Number(item.numHours);
  const workedHours = Number.isNaN(parsedNumHours) ? 0 : Math.max(0, roundToHalf(parsedNumHours));
  return workedHours > 0 ? roundToHalf(workedHours + lunchHours) : 0;
}

function accumulateWorkedHours(days, { workWeekDays, flexibleSchedule, mandatoryRestDayOfWeek }, safeSalary) {
  const sumTotalTipoHora = createEmptyHoursMap();
  const pagoPorTipoHora = {
    recargo_nocturno: 0,
    extra_diurna: 0,
    extra_nocturna: 0,
    dominical_diurna: 0,
    extra_dominical_diurna: 0,
    dominical_nocturna: 0,
    extra_dominical_nocturna: 0,
  };

  let pagoHoras = 0;
  let sundayBaseRateWeightedSum = 0;
  let sundayFullFactorWeightedSum = 0;
  let sundayHoursCount = 0;

  const weeklyOrdinarySlotsUsed = new Map();
  const weeklyOvertimeHours = new Map();
  const overtimeDailyExceeded = [];
  const dayBreakdowns = {};

  for (const item of days) {
    if (item.worked === false) continue;

    const startHour = normalizeHalfHour(item.startHour, 6);
    const lunchHours = Math.max(0, roundToHalf(Number(item.lunchHours) || 0));
    const elapsedHours = resolveDayElapsedHours(item, startHour, lunchHours);
    if (elapsedHours <= 0) continue;

    const parsedDate = convertInputDate(item.date);
    const workedSlots = listWorkedSlots(parsedDate, startHour, elapsedHours, lunchHours);
    if (workedSlots.length === 0) continue;

    // En jornada pactada L–V (5 días), trabajar un sábado no festivo/descanso excede la jornada semanal ordinaria
    const isUnscheduledSaturday =
      workWeekDays === 5 &&
      parsedDate.getDay() === 6 &&
      !esDiaDescansoObligatorio(parsedDate, mandatoryRestDayOfWeek);

    const weekKey = getIsoWeekKey(parsedDate);
    const weeklyMaxSlots = getHorasSemanales(parsedDate) * 2;
    const usedThisWeek = weeklyOrdinarySlotsUsed.get(weekKey) || 0;
    const remainingWeeklyOrdinarySlots = flexibleSchedule
      ? Math.max(0, weeklyMaxSlots - usedThisWeek)
      : Infinity;

    const classified = classifySlots(workedSlots, {
      workWeekDays,
      flexibleSchedule,
      forceAllOvertime: isUnscheduledSaturday,
      remainingWeeklyOrdinarySlots,
      mandatoryRestDayOfWeek,
    });

    let dayOvertimeHours = 0;
    let dayNonRestOrdinarySlots = 0;
    const dayHoursByType = createEmptyHoursMap();
    let dayExtraPay = 0;

    for (let i = 0; i < classified.length; i++) {
      const tipo = classified[i];
      const slotDate = workedSlots[i];
      sumTotalTipoHora[tipo] += SLOT_HOURS;
      dayHoursByType[tipo] += SLOT_HOURS;

      if (tipo === 'ordinaria' || tipo === 'recargo_nocturno') {
        dayNonRestOrdinarySlots += 1;
      }

      if (isOvertimeType(tipo)) {
        dayOvertimeHours += SLOT_HOURS;
      }

      if (tipo !== 'ordinaria') {
        const factor = getCostHours(slotDate)[tipo];
        const hourRate = safeSalary / getHorasMensuales(slotDate);
        const amount = hourRate * factor * SLOT_HOURS;
        pagoPorTipoHora[tipo] += amount;
        pagoHoras += amount;
        dayExtraPay += amount;

        if (tipo === 'dominical_diurna' || tipo === 'dominical_nocturna') {
          sundayBaseRateWeightedSum += hourRate * SLOT_HOURS;
          sundayFullFactorWeightedSum += hourRate * (1 + getRecargoDominical(slotDate)) * SLOT_HOURS;
          sundayHoursCount += SLOT_HOURS;
        }
      }
    }

    dayBreakdowns[item.date] = {
      hoursByType: dayHoursByType,
      extraPay: dayExtraPay,
    };

    if (dayNonRestOrdinarySlots > 0) {
      weeklyOrdinarySlotsUsed.set(weekKey, usedThisWeek + dayNonRestOrdinarySlots);
    }

    if (dayOvertimeHours > 0) {
      weeklyOvertimeHours.set(weekKey, (weeklyOvertimeHours.get(weekKey) || 0) + dayOvertimeHours);
      if (dayOvertimeHours > 2) {
        overtimeDailyExceeded.push({ date: item.date, hours: roundToHalf(dayOvertimeHours) });
      }
    }
  }

  const overtimeWeeklyExceeded = [];
  for (const [weekStart, hours] of weeklyOvertimeHours.entries()) {
    if (hours > 12) {
      overtimeWeeklyExceeded.push({ weekStart, hours: roundToHalf(hours) });
    }
  }

  const totalHorasDominicales =
    sumTotalTipoHora.dominical_diurna + sumTotalTipoHora.dominical_nocturna;

  return {
    sumTotalTipoHora,
    pagoPorTipoHora,
    dayBreakdowns,
    pagoHoras,
    totalHorasDominicales,
    sundayBaseRateWeightedSum,
    sundayFullFactorWeightedSum,
    sundayHoursCount,
    overtimeDailyExceeded,
    overtimeWeeklyExceeded,
    overtimePeriodExceeded: null,
  };
}

function accumulateManualHours(manualHours, referenceDate, safeSalary, diasPeriodo) {
  const sumTotalTipoHora = createEmptyHoursMap();
  const pagoPorTipoHora = {
    recargo_nocturno: 0,
    extra_diurna: 0,
    extra_nocturna: 0,
    dominical_diurna: 0,
    extra_dominical_diurna: 0,
    dominical_nocturna: 0,
    extra_dominical_nocturna: 0,
  };

  const factors = getCostHours(referenceDate);
  const hourRate = safeSalary / getHorasMensuales(referenceDate);
  const recargoDominical = getRecargoDominical(referenceDate);

  let pagoHoras = 0;
  let sundayBaseRateWeightedSum = 0;
  let sundayFullFactorWeightedSum = 0;
  let sundayHoursCount = 0;

  for (const key of MANUAL_HOUR_KEYS) {
    const h = parseManualHourValue(manualHours?.[key]);
    sumTotalTipoHora[key] = h;
    const amount = hourRate * factors[key] * h;
    pagoPorTipoHora[key] = amount;
    pagoHoras += amount;

    if (key === 'dominical_diurna' || key === 'dominical_nocturna') {
      sundayBaseRateWeightedSum += hourRate * h;
      sundayFullFactorWeightedSum += hourRate * (1 + recargoDominical) * h;
      sundayHoursCount += h;
    }
  }

  const totalOvertimeHours =
    sumTotalTipoHora.extra_diurna +
    sumTotalTipoHora.extra_nocturna +
    sumTotalTipoHora.extra_dominical_diurna +
    sumTotalTipoHora.extra_dominical_nocturna;

  const periodLimit = diasPeriodo > 0 ? Math.round(((12 * diasPeriodo) / 7) * 10) / 10 : 12;
  const overtimePeriodExceeded =
    totalOvertimeHours > periodLimit + 1e-9
      ? { hours: Math.round(totalOvertimeHours * 100) / 100, limit: periodLimit }
      : null;

  const totalHorasDominicales =
    sumTotalTipoHora.dominical_diurna + sumTotalTipoHora.dominical_nocturna;

  return {
    sumTotalTipoHora,
    pagoPorTipoHora,
    dayBreakdowns: {},
    pagoHoras,
    totalHorasDominicales,
    sundayBaseRateWeightedSum,
    sundayFullFactorWeightedSum,
    sundayHoursCount,
    overtimeDailyExceeded: [],
    overtimeWeeklyExceeded: [],
    overtimePeriodExceeded,
  };
}

function evaluateCompensatorio(
  rawCompensatorio,
  compensatorioMode,
  { totalHorasDominicales, sundayBaseRateWeightedSum, sundayFullFactorWeightedSum, sundayHoursCount },
  salaryHour
) {
  const safeCompensatorio = Number.isFinite(rawCompensatorio) ? rawCompensatorio : 0;
  const safeCompensatorioMode = compensatorioMode === 'ocasional' ? 'ocasional' : 'habitual';

  let compensatorioError = null;
  if (safeCompensatorio < 0) {
    compensatorioError = 'El número de horas con compensatorio no puede ser negativo.';
  } else if (safeCompensatorio > totalHorasDominicales) {
    compensatorioError = `El número de horas con compensatorio (${formatHours(safeCompensatorio)}) no debe ser mayor al número de horas dominicales/festivas (${formatHours(totalHorasDominicales)}).`;
  }

  const appliedCompensatorio = compensatorioError ? 0 : safeCompensatorio;
  let compensatorioHourValue = salaryHour;
  if (sundayHoursCount > 0) {
    compensatorioHourValue =
      safeCompensatorioMode === 'ocasional'
        ? sundayFullFactorWeightedSum / sundayHoursCount
        : sundayBaseRateWeightedSum / sundayHoursCount;
  }

  return {
    compensatorio: appliedCompensatorio,
    compensatorioMode: safeCompensatorioMode,
    valorHorasCompensatorio: appliedCompensatorio * compensatorioHourValue,
    compensatorioError,
  };
}

function evaluateNovedades(rawNovedades, diasPeriodo, salaryDay, safeSalary, smmlv, periodMeta) {
  const rawAusencia = Math.max(0, Math.floor(Number(rawNovedades?.ausenciaNoRemunerada) || 0));
  const rawIncapEps = Math.max(0, Math.floor(Number(rawNovedades?.incapacidadEps) || 0));
  const rawIncapArl = Math.max(0, Math.floor(Number(rawNovedades?.incapacidadArl) || 0));
  const rawVacaciones = Math.max(0, Math.floor(Number(rawNovedades?.vacaciones) || 0));
  const totalNovedadesRaw = rawAusencia + rawIncapEps + rawIncapArl + rawVacaciones;

  let novedadesError = null;
  if (totalNovedadesRaw > diasPeriodo) {
    novedadesError = `El total de días de novedades (${totalNovedadesRaw}) no puede superar los días comerciales ${periodMeta.ofNoun} (${diasPeriodo}).`;
  }

  const diasAusencia = novedadesError ? 0 : rawAusencia;
  const diasIncapEps = novedadesError ? 0 : rawIncapEps;
  const diasIncapArl = novedadesError ? 0 : rawIncapArl;
  const diasVacaciones = novedadesError ? 0 : rawVacaciones;
  const totalNovedadesDias = diasAusencia + diasIncapEps + diasIncapArl + diasVacaciones;

  const diasBasicoOrdinario = Math.max(0, diasPeriodo - totalNovedadesDias);
  const diasTransporte = diasBasicoOrdinario;

  // Incapacidad EPS: 66.67% del salario diario, con piso legal de 1 SMMLV/30 (Sentencia C-543/2007)
  const smmlvDia = smmlv / 30;
  const incapEpsDia = safeSalary > 0 ? Math.max(salaryDay * (2 / 3), Math.min(salaryDay, smmlvDia)) : 0;

  return {
    novedades: {
      ausenciaNoRemunerada: diasAusencia,
      incapacidadEps: diasIncapEps,
      incapacidadArl: diasIncapArl,
      vacaciones: diasVacaciones,
    },
    novedadesError,
    diasBasicoOrdinario,
    diasTransporte,
    pagoDias: salaryDay * diasBasicoOrdinario,
    pagoIncapEps: incapEpsDia * diasIncapEps,
    pagoIncapArl: salaryDay * diasIncapArl,
    pagoVacaciones: salaryDay * diasVacaciones,
  };
}

function calculateEmployeeDeductions(baseSalarial, diasPeriodo, diasAusencia, smmlv, referenceDate) {
  // Tope IBC 25 SMMLV (Ley 797 de 2003 Art. 5) y Fondo de Solidaridad Pensional (>= 4 SMMLV)
  const diasCotizados = Math.max(0, diasPeriodo - diasAusencia);
  const maxIbcPeriod = diasCotizados > 0 ? ((25 * smmlv) / 30) * diasCotizados : 0;
  const ibc =
    maxIbcPeriod > 0
      ? Math.min(Math.max(0, baseSalarial), maxIbcPeriod)
      : Math.max(0, baseSalarial);
  const ibcCapped = maxIbcPeriod > 0 && baseSalarial > maxIbcPeriod;
  const monthlyEquivalentIbc = diasCotizados > 0 ? (ibc / diasCotizados) * 30 : 0;
  const is2027HealthReform = is2027HealthReformActive(referenceDate);
  const saludRate = getEmployeeHealthRate(monthlyEquivalentIbc, smmlv, referenceDate);
  const fspRate = getFspRate(monthlyEquivalentIbc, smmlv);

  const salud = ibc * saludRate;
  const pension = ibc * 0.04;
  const fsp = ibc * fspRate;
  const totalDeducciones = salud + pension + fsp;

  return {
    diasCotizados,
    ibc,
    ibcCapped,
    monthlyEquivalentIbc,
    is2027HealthReform,
    saludRate,
    fspRate,
    salud,
    pension,
    fsp,
    totalDeducciones,
  };
}

/**
 * @param {Object} params
 * @param {number} params.salaryMonth
 * @param {number} params.auxilioTransporteMonth
 * @param {import('../types.js').DayEntry[]} [params.days]
 * @param {import('../types.js').PeriodType} [params.periodType]
 * @param {import('../types.js').InputMode} [params.inputMode]
 * @param {Partial<import('../types.js').ManualHours> | null} [params.manualHours]
 * @param {string | null} [params.startDate]
 * @param {number} [params.compensatorio]
 * @param {'habitual' | 'ocasional'} [params.compensatorioMode]
 * @param {number} [params.workWeekDays]
 * @param {boolean} [params.flexibleSchedule]
 * @param {number} [params.mandatoryRestDayOfWeek]
 * @param {Partial<import('../types.js').Novedades>} [params.novedades]
 * @returns {import('../types.js').PayrollResult}
 */
export function calculatePayroll({
  salaryMonth,
  auxilioTransporteMonth,
  days = [],
  periodType = 'quincenal',
  inputMode = 'daily',
  manualHours = null,
  startDate = null,
  compensatorio = 0,
  compensatorioMode = 'habitual',
  workWeekDays = 6,
  flexibleSchedule = false,
  mandatoryRestDayOfWeek = 0,
  novedades = {},
}) {
  const safePeriodType = normalizePeriodType(periodType);
  const safeInputMode = normalizeInputMode(inputMode);
  const periodMeta = PERIOD_META[safePeriodType];
  const safeSalary = Number.isFinite(salaryMonth) && salaryMonth > 0 ? salaryMonth : 0;
  const safeAuxilio = Number.isFinite(auxilioTransporteMonth) && auxilioTransporteMonth > 0 ? auxilioTransporteMonth : 0;
  const safeWorkWeekDays = workWeekDays === 5 ? 5 : 6;
  const safeFlexible = safeWorkWeekDays === 5 && Boolean(flexibleSchedule);
  const safeRestDay = normalizeRestDayOfWeek(mandatoryRestDayOfWeek);
  const safeDays = Array.isArray(days) ? days : [];

  const referenceDate =
    safeDays.length > 0
      ? convertInputDate(safeDays[0].date)
      : startDate
        ? convertInputDate(startDate)
        : new Date();
  const legalValues = getLegalValuesForDate(referenceDate);
  const smmlv = legalValues.smmlv;
  const auxilioTransporteLegal = legalValues.auxilioTransporte;
  const diasPeriodo =
    safeInputMode === 'totals' || safeDays.length > 0
      ? getDiasPeriodo(referenceDate, safePeriodType)
      : 0;
  const diasQuincena = diasPeriodo;
  const horasMensuales = getHorasMensuales(referenceDate);
  const horasSemanales = getHorasSemanales(referenceDate);
  const ordinaryHoursPerDay = getHorasOrdinariasDia(referenceDate, safeWorkWeekDays, safeFlexible);
  const salaryDay = safeSalary / 30;
  const salaryHour = safeSalary / horasMensuales;
  const auxilioTransporteDia = safeAuxilio / 30;

  let endDateObj = null;
  if (safeDays.length > 0) {
    endDateObj = convertInputDate(safeDays[safeDays.length - 1].date);
  } else if (startDate) {
    const periodDates = buildPeriodDates(startDate, safePeriodType);
    if (periodDates.length > 0) {
      endDateObj = periodDates[periodDates.length - 1];
    }
  }

  const hasMidPeriodRuleChange =
    safeInputMode === 'totals' &&
    Boolean(endDateObj) &&
    (getHorasMensuales(referenceDate) !== getHorasMensuales(endDateObj) ||
      getRecargoDominical(referenceDate) !== getRecargoDominical(endDateObj));

  const hoursSummary =
    safeInputMode === 'totals'
      ? accumulateManualHours(manualHours, referenceDate, safeSalary, diasPeriodo)
      : accumulateWorkedHours(
          safeDays,
          {
            workWeekDays: safeWorkWeekDays,
            flexibleSchedule: safeFlexible,
            mandatoryRestDayOfWeek: safeRestDay,
          },
          safeSalary
        );

  const novResult = evaluateNovedades(novedades, diasPeriodo, salaryDay, safeSalary, smmlv, periodMeta);
  const pagoDiasTransporte = auxilioTransporteDia * novResult.diasTransporte;

  const compResult = evaluateCompensatorio(compensatorio, compensatorioMode, hoursSummary, salaryHour);

  const baseSalarial =
    hoursSummary.pagoHoras +
    novResult.pagoDias +
    novResult.pagoIncapEps +
    novResult.pagoIncapArl +
    novResult.pagoVacaciones -
    compResult.valorHorasCompensatorio;
  const totalDevengado = baseSalarial + pagoDiasTransporte;

  const deductions = calculateEmployeeDeductions(
    baseSalarial,
    diasPeriodo,
    novResult.novedades.ausenciaNoRemunerada,
    smmlv,
    referenceDate
  );
  const salarioTotal = baseSalarial - deductions.totalDeducciones + pagoDiasTransporte;

  return {
    periodType: safePeriodType,
    inputMode: safeInputMode,
    sumTotalTipoHora: hoursSummary.sumTotalTipoHora,
    pagoPorTipoHora: hoursSummary.pagoPorTipoHora,
    dayBreakdowns: hoursSummary.dayBreakdowns,
    pagoHoras: hoursSummary.pagoHoras,
    totalHorasDominicales: hoursSummary.totalHorasDominicales,
    diasPeriodo,
    diasQuincena,
    diasBasicoOrdinario: novResult.diasBasicoOrdinario,
    diasTransporte: novResult.diasTransporte,
    diasCotizados: deductions.diasCotizados,
    horasMensuales,
    horasSemanales,
    ordinaryHoursPerDay,
    workWeekDays: safeWorkWeekDays,
    flexibleSchedule: safeFlexible,
    mandatoryRestDayOfWeek: safeRestDay,
    salaryDay,
    salaryHour,
    pagoDias: novResult.pagoDias,
    pagoIncapEps: novResult.pagoIncapEps,
    pagoIncapArl: novResult.pagoIncapArl,
    pagoVacaciones: novResult.pagoVacaciones,
    pagoDiasTransporte,
    novedades: novResult.novedades,
    novedadesError: novResult.novedadesError,
    compensatorio: compResult.compensatorio,
    compensatorioMode: compResult.compensatorioMode,
    valorHorasCompensatorio: compResult.valorHorasCompensatorio,
    baseSalarial,
    ibc: deductions.ibc,
    ibcCapped: deductions.ibcCapped,
    monthlyEquivalentIbc: deductions.monthlyEquivalentIbc,
    totalDevengado,
    saludRate: deductions.saludRate,
    salud: deductions.salud,
    pension: deductions.pension,
    fspRate: deductions.fspRate,
    fsp: deductions.fsp,
    totalDeducciones: deductions.totalDeducciones,
    salarioTotal,
    smmlv,
    auxilioTransporteLegal,
    legalValuesYear: legalValues.year,
    requestedYear: legalValues.requestedYear,
    legalValuesClamped: legalValues.isClamped,
    is2027HealthReform: deductions.is2027HealthReform,
    exceedsTwoSmmlv: safeAuxilio > 0 && safeSalary > 2 * smmlv,
    compensatorioError: compResult.compensatorioError,
    overtimeDailyExceeded: hoursSummary.overtimeDailyExceeded,
    overtimeWeeklyExceeded: hoursSummary.overtimeWeeklyExceeded,
    overtimePeriodExceeded: hoursSummary.overtimePeriodExceeded,
    hasOvertimeCapWarning:
      hoursSummary.overtimeDailyExceeded.length > 0 ||
      hoursSummary.overtimeWeeklyExceeded.length > 0 ||
      Boolean(hoursSummary.overtimePeriodExceeded),
    hasMidPeriodRuleChange,
    recargoDominicalPercent: Math.round(getRecargoDominical(referenceDate) * 100),
    nightStartHour: getNightStartHour(referenceDate),
  };
}
