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
  getPartTimeWeeklyBracket,
  getPeriodMonthlyFactor,
  getRecargoDominical,
  is2027HealthReformActive,
  normalizeContractType,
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

function accumulateWorkedHours(
  days,
  { workWeekDays, flexibleSchedule, mandatoryRestDayOfWeek, isPartTime = false },
  safeSalary
) {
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
  let workedDaysCount = 0;
  let ordinaryWorkedDaysCount = 0;
  const weeklyOrdinaryDays = new Map();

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

    const isRestDayDate = esDiaDescansoObligatorio(parsedDate, mandatoryRestDayOfWeek);
    // En jornada pactada L–V (5 días) de tiempo completo, trabajar un sábado no festivo/descanso excede la jornada semanal ordinaria.
    // En trabajo por días, el sábado es un día ordinario pactable.
    const isUnscheduledSaturday =
      !isPartTime &&
      workWeekDays === 5 &&
      parsedDate.getDay() === 6 &&
      !isRestDayDate;

    const weekKey = getIsoWeekKey(parsedDate);
    workedDaysCount += 1;
    if (!isRestDayDate) {
      ordinaryWorkedDaysCount += 1;
      weeklyOrdinaryDays.set(weekKey, (weeklyOrdinaryDays.get(weekKey) || 0) + 1);
    }

    const weeklyMaxSlots = getHorasSemanales(parsedDate) * 2;
    const usedThisWeek = weeklyOrdinarySlotsUsed.get(weekKey) || 0;
    const remainingWeeklyOrdinarySlots = Math.max(0, weeklyMaxSlots - usedThisWeek);

    const classified = classifySlots(workedSlots, {
      workWeekDays: isPartTime ? 5 : workWeekDays,
      flexibleSchedule: isPartTime ? false : flexibleSchedule,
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
        const recargoDominical = getRecargoDominical(slotDate);
        let factor = getCostHours(slotDate)[tipo];
        // En trabajo por días, pagoDias ya remunera 1.0x cada día laborado; evitar doble conteo de base en dominical/festivo ordinario
        if (isPartTime && tipo === 'dominical_diurna') {
          factor = recargoDominical;
        } else if (isPartTime && tipo === 'dominical_nocturna') {
          factor = +(recargoDominical + 0.35).toFixed(2);
        }
        const hourRate = safeSalary / getHorasMensuales(slotDate);
        const amount = hourRate * factor * SLOT_HOURS;
        pagoPorTipoHora[tipo] += amount;
        pagoHoras += amount;
        dayExtraPay += amount;

        if (tipo === 'dominical_diurna' || tipo === 'dominical_nocturna') {
          sundayBaseRateWeightedSum += hourRate * SLOT_HOURS;
          sundayFullFactorWeightedSum += hourRate * (1 + recargoDominical) * SLOT_HOURS;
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
    workedDaysCount,
    ordinaryWorkedDaysCount,
    weeklyOrdinaryDays,
  };
}

function accumulateManualHours(
  manualHours,
  referenceDate,
  safeSalary,
  diasPeriodo,
  { isPartTime = false } = {}
) {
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
    let factor = factors[key];
    if (isPartTime && key === 'dominical_diurna') {
      factor = recargoDominical;
    } else if (isPartTime && key === 'dominical_nocturna') {
      factor = +(recargoDominical + 0.35).toFixed(2);
    }
    const amount = hourRate * factor * h;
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
    workedDaysCount: 0,
    ordinaryWorkedDaysCount: 0,
    weeklyOrdinaryDays: new Map(),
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
  // Piso IBC 1 SMMLV proporcional (Ley 100 de 1993 Art. 18), tope IBC 25 SMMLV (Ley 797 de 2003 Art. 5) y FSP (>= 4 SMMLV)
  const diasCotizados = Math.max(0, diasPeriodo - diasAusencia);
  const safeBase = Math.max(0, baseSalarial);
  const minIbcPeriod = diasCotizados > 0 && safeBase > 0 ? (smmlv / 30) * diasCotizados : 0;
  const maxIbcPeriod = diasCotizados > 0 ? ((25 * smmlv) / 30) * diasCotizados : 0;
  const flooredBase = minIbcPeriod > 0 ? Math.max(safeBase, minIbcPeriod) : safeBase;
  const ibc = maxIbcPeriod > 0 ? Math.min(flooredBase, maxIbcPeriod) : flooredBase;
  const ibcFloored = minIbcPeriod > 0 && safeBase + 1e-6 < minIbcPeriod;
  const ibcCapped = maxIbcPeriod > 0 && safeBase - 1e-6 > maxIbcPeriod;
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
    ibcFloored,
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
 * @param {import('../types.js').ContractType} [params.contractType]
 * @param {number | null} [params.dailySalary]
 * @param {boolean} [params.includeProportionalSundayRest]
 * @param {boolean} [params.hasSubsidizedOrBeneficiaryHealth]
 * @param {number | string | null} [params.monthlyWorkedDaysOverride]
 * @param {number | string | null} [params.manualWorkedDays]
 * @param {Partial<import('../types.js').ManualHours> | null} [params.manualHours]
 * @param {string | null} [params.startDate]
 * @param {number} [params.compensatorio]
 * @param {'habitual' | 'ocasional'} [params.compensatorioMode]
 * @param {number} [params.workWeekDays]
 * @param {boolean} [params.flexibleSchedule]
 * @param {number} [params.mandatoryRestDayOfWeek]
 * @param {Partial<import('../types.js').Novedades>} [params.novedades]
 * @param {boolean} [params.forceExtralegalAuxilio]
 * @returns {import('../types.js').PayrollResult}
 */
export function calculatePayroll({
  salaryMonth,
  auxilioTransporteMonth,
  days = [],
  periodType = 'quincenal',
  inputMode = 'daily',
  contractType = 'tiempo_completo',
  dailySalary = null,
  includeProportionalSundayRest = true,
  hasSubsidizedOrBeneficiaryHealth = true,
  monthlyWorkedDaysOverride = null,
  manualWorkedDays = null,
  manualHours = null,
  startDate = null,
  compensatorio = 0,
  compensatorioMode = 'habitual',
  workWeekDays = 6,
  flexibleSchedule = false,
  mandatoryRestDayOfWeek = 0,
  novedades = {},
  forceExtralegalAuxilio = false,
}) {
  const safePeriodType = normalizePeriodType(periodType);
  const safeInputMode = normalizeInputMode(inputMode);
  const safeContractType = normalizeContractType(contractType);
  const isPartTime = safeContractType === 'por_dias';
  const periodMeta = PERIOD_META[safePeriodType];
  const safeSalary = Number.isFinite(salaryMonth) && salaryMonth > 0 ? salaryMonth : 0;
  const safeAuxilio = Number.isFinite(auxilioTransporteMonth) && auxilioTransporteMonth > 0 ? auxilioTransporteMonth : 0;
  const safeForceExtralegalAuxilio = Boolean(forceExtralegalAuxilio);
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

  let endDateObj = null;
  if (safeDays.length > 0) {
    endDateObj = convertInputDate(safeDays[safeDays.length - 1].date);
  } else if (startDate) {
    const periodDates = buildPeriodDates(startDate, safePeriodType);
    if (periodDates.length > 0) {
      endDateObj = periodDates[periodDates.length - 1];
    }
  }

  const legalReferenceDate = endDateObj || referenceDate;
  const crossesYearBoundary =
    Boolean(endDateObj) && referenceDate.getFullYear() !== endDateObj.getFullYear();
  const legalValues = getLegalValuesForDate(legalReferenceDate);
  const smmlv = legalValues.smmlv;
  const auxilioTransporteLegal = legalValues.auxilioTransporte;
  const belowMinMonthlyWage = !isPartTime && safeSalary > 0 && safeSalary < smmlv - 1;
  const diasPeriodo =
    safeInputMode === 'totals' || safeDays.length > 0
      ? getDiasPeriodo(referenceDate, safePeriodType)
      : 0;
  const diasQuincena = diasPeriodo;
  const horasMensuales = getHorasMensuales(referenceDate);
  const horasSemanales = getHorasSemanales(referenceDate);
  const ordinaryHoursPerDay = isPartTime
    ? 8
    : getHorasOrdinariasDia(referenceDate, safeWorkWeekDays, safeFlexible);
  const minDailyLegal = smmlv / 30;

  const hasMidPeriodRuleChange =
    safeInputMode === 'totals' &&
    Boolean(endDateObj) &&
    (getHorasMensuales(referenceDate) !== getHorasMensuales(endDateObj) ||
      getRecargoDominical(referenceDate) !== getRecargoDominical(endDateObj) ||
      getNightStartHour(referenceDate) !== getNightStartHour(endDateObj));

  if (isPartTime) {
    const safeDailySalary =
      Number.isFinite(dailySalary) && dailySalary > 0 ? dailySalary : 0;
    const belowMinDailyWage = safeDailySalary > 0 && safeDailySalary < minDailyLegal - 1;
    const effectiveMonthlySalary = safeDailySalary * 30;
    const exceedsTwoSmmlv = safeAuxilio > 0 && effectiveMonthlySalary > 2 * smmlv;
    const auxilioAutoDropped = exceedsTwoSmmlv && !safeForceExtralegalAuxilio;
    const effectiveAuxilioMonth = auxilioAutoDropped ? 0 : safeAuxilio;
    const auxilioTransporteDia = effectiveAuxilioMonth / 30;
    const salaryDay = safeDailySalary;
    const salaryHour = effectiveMonthlySalary / horasMensuales;

    const hoursSummary =
      safeInputMode === 'totals'
        ? accumulateManualHours(manualHours, referenceDate, effectiveMonthlySalary, diasPeriodo, {
            isPartTime: true,
          })
        : accumulateWorkedHours(
            safeDays,
            {
              workWeekDays: 5,
              flexibleSchedule: false,
              mandatoryRestDayOfWeek: safeRestDay,
              isPartTime: true,
            },
            effectiveMonthlySalary
          );

    const workedDaysInPeriod =
      safeInputMode === 'totals'
        ? Math.max(0, Math.min(diasPeriodo, Math.floor(Number(manualWorkedDays) || 0)))
        : hoursSummary.workedDaysCount;

    const maxOrdinaryByPeriod =
      safePeriodType === 'semanal'
        ? 6
        : safePeriodType === 'decadal'
          ? 9
          : safePeriodType === 'quincenal'
            ? 13
            : 26;
    let ordinaryWorkedDaysInPeriod = Math.min(maxOrdinaryByPeriod, workedDaysInPeriod);
    if (safeInputMode !== 'totals') {
      let cappedOrdinary = 0;
      for (const count of hoursSummary.weeklyOrdinaryDays.values()) {
        cappedOrdinary += Math.min(6, count);
      }
      ordinaryWorkedDaysInPeriod = cappedOrdinary;
    }

    const safeIncludeSundayRest = Boolean(includeProportionalSundayRest);
    const safeHasSubsidizedHealth = Boolean(hasSubsidizedOrBeneficiaryHealth);
    const pagoDias = safeDailySalary * workedDaysInPeriod;
    const pagoDescansoDominical = safeIncludeSundayRest
      ? (safeDailySalary / 6) * ordinaryWorkedDaysInPeriod
      : 0;
    const pagoDiasTransporte = auxilioTransporteDia * workedDaysInPeriod;
    const baseSalarial = pagoDias + pagoDescansoDominical + hoursSummary.pagoHoras;
    const totalDevengado = baseSalarial + pagoDiasTransporte;

    const periodMonthlyFactor = getPeriodMonthlyFactor(safePeriodType);
    const monthlyWorkedDaysProjected =
      safePeriodType === 'mensual'
        ? workedDaysInPeriod
        : Math.min(30, workedDaysInPeriod * periodMonthlyFactor);
    const hasOverride =
      safePeriodType !== 'mensual' &&
      monthlyWorkedDaysOverride !== null &&
      monthlyWorkedDaysOverride !== undefined &&
      monthlyWorkedDaysOverride !== '' &&
      Number.isFinite(Number(monthlyWorkedDaysOverride));
    const monthlyWorkedDays = hasOverride
      ? Math.max(0, Math.min(30, Math.floor(Number(monthlyWorkedDaysOverride))))
      : monthlyWorkedDaysProjected;

    let monthlySalaryEquivalent = 0;
    if (safePeriodType === 'mensual') {
      monthlySalaryEquivalent = baseSalarial;
    } else if (workedDaysInPeriod > 0) {
      monthlySalaryEquivalent = (baseSalarial / workedDaysInPeriod) * monthlyWorkedDays;
    } else if (monthlyWorkedDays > 0) {
      monthlySalaryEquivalent =
        safeDailySalary * (safeIncludeSundayRest ? 7 / 6 : 1) * monthlyWorkedDays;
    }

    const is2027HealthReform = is2027HealthReformActive(legalReferenceDate);
    let socialSecurityScheme = /** @type {import('../types.js').SocialSecurityScheme} */ ('none');
    let contributivoReason = null;
    let partTimeBracket = null;
    let monthlyIbc = 0;
    let monthlyArlIbc = 0;
    let saludRate = 0;
    let fspRate = 0;
    let monthlySalud = 0;
    let monthlyPension = 0;
    let monthlyFsp = 0;
    let monthlyTotalDeducciones = 0;
    let ibcCapped = false;
    let ibcFlooredToSmmlv = false;

    if (monthlyWorkedDays > 0) {
      if (
        monthlyWorkedDays < 30 &&
        monthlySalaryEquivalent < smmlv &&
        safeHasSubsidizedHealth
      ) {
        socialSecurityScheme = 'cotizante51';
        partTimeBracket = getPartTimeWeeklyBracket(monthlyWorkedDays, smmlv);
        monthlyIbc = partTimeBracket.ibc;
        monthlyArlIbc = smmlv;
        saludRate = 0;
        fspRate = 0;
        monthlySalud = 0;
        monthlyPension = monthlyIbc * 0.04;
        monthlyFsp = 0;
        monthlyTotalDeducciones = monthlyPension;
      } else {
        socialSecurityScheme = 'contributivo';
        if (monthlySalaryEquivalent >= smmlv) {
          contributivoReason = 'earns_smmlv_or_more';
        } else if (!safeHasSubsidizedHealth) {
          contributivoReason = 'no_subsidized_health';
        } else {
          contributivoReason = 'full_month_days';
        }
        monthlyIbc = Math.min(25 * smmlv, Math.max(smmlv, monthlySalaryEquivalent));
        monthlyArlIbc = monthlyIbc;
        ibcCapped = monthlySalaryEquivalent > 25 * smmlv;
        ibcFlooredToSmmlv = monthlySalaryEquivalent < smmlv;
        saludRate = getEmployeeHealthRate(monthlyIbc, smmlv, legalReferenceDate);
        fspRate = getFspRate(monthlyIbc, smmlv);
        monthlySalud = monthlyIbc * saludRate;
        monthlyPension = monthlyIbc * 0.04;
        monthlyFsp = monthlyIbc * fspRate;
        monthlyTotalDeducciones = monthlySalud + monthlyPension + monthlyFsp;
      }
    }

    const periodPilaRatio =
      safePeriodType === 'mensual'
        ? 1
        : workedDaysInPeriod > 0 && monthlyWorkedDays > 0
          ? Math.min(1, workedDaysInPeriod / monthlyWorkedDays)
          : 0;

    const ibc = monthlyIbc * periodPilaRatio;
    const salud = monthlySalud * periodPilaRatio;
    const pension = monthlyPension * periodPilaRatio;
    const fsp = monthlyFsp * periodPilaRatio;
    const totalDeducciones = monthlyTotalDeducciones * periodPilaRatio;
    const salarioTotal = baseSalarial - totalDeducciones + pagoDiasTransporte;

    const monthlyPila =
      monthlyWorkedDays > 0
        ? {
            ibc: monthlyIbc,
            arlIbc: monthlyArlIbc,
            salud: monthlySalud,
            pension: monthlyPension,
            fsp: monthlyFsp,
            totalDeducciones: monthlyTotalDeducciones,
            saludRate,
            fspRate,
            ibcCapped,
            ibcFlooredToSmmlv,
          }
        : null;

    return {
      periodType: safePeriodType,
      inputMode: safeInputMode,
      contractType: safeContractType,
      dailySalary: safeDailySalary,
      minDailyLegal,
      belowMinDailyWage,
      workedDaysInPeriod,
      ordinaryWorkedDaysInPeriod,
      includeProportionalSundayRest: safeIncludeSundayRest,
      pagoDescansoDominical,
      hasSubsidizedOrBeneficiaryHealth: safeHasSubsidizedHealth,
      monthlyWorkedDays,
      monthlyWorkedDaysProjected,
      monthlyWorkedDaysIsOverride: hasOverride,
      monthlySalaryEquivalent,
      socialSecurityScheme,
      contributivoReason,
      periodPilaRatio,
      partTimeBracket,
      monthlyPila,
      sumTotalTipoHora: hoursSummary.sumTotalTipoHora,
      pagoPorTipoHora: hoursSummary.pagoPorTipoHora,
      dayBreakdowns: hoursSummary.dayBreakdowns,
      pagoHoras: hoursSummary.pagoHoras,
      totalHorasDominicales: hoursSummary.totalHorasDominicales,
      diasPeriodo,
      diasQuincena,
      diasBasicoOrdinario: workedDaysInPeriod,
      diasTransporte: workedDaysInPeriod,
      diasCotizados: monthlyWorkedDays,
      horasMensuales,
      horasSemanales,
      ordinaryHoursPerDay,
      workWeekDays: 5,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: safeRestDay,
      salaryDay,
      salaryHour,
      pagoDias,
      pagoIncapEps: 0,
      pagoIncapArl: 0,
      pagoVacaciones: 0,
      pagoDiasTransporte,
      novedades: {
        ausenciaNoRemunerada: 0,
        incapacidadEps: 0,
        incapacidadArl: 0,
        vacaciones: 0,
      },
      novedadesError: null,
      compensatorio: 0,
      compensatorioMode: 'habitual',
      valorHorasCompensatorio: 0,
      compensatorioError: null,
      baseSalarial,
      ibc,
      ibcFloored: ibcFlooredToSmmlv,
      ibcCapped,
      monthlyEquivalentIbc: monthlyIbc,
      totalDevengado,
      saludRate,
      salud,
      pension,
      fspRate,
      fsp,
      totalDeducciones,
      salarioTotal,
      smmlv,
      auxilioTransporteLegal,
      legalValuesYear: legalValues.year,
      requestedYear: legalValues.requestedYear,
      legalValuesClamped: legalValues.isClamped,
      is2027HealthReform,
      belowMinMonthlyWage: false,
      crossesYearBoundary,
      exceedsTwoSmmlv,
      forceExtralegalAuxilio: safeForceExtralegalAuxilio,
      auxilioAutoDropped,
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

  const exceedsTwoSmmlv = safeAuxilio > 0 && safeSalary > 2 * smmlv;
  const auxilioAutoDropped = exceedsTwoSmmlv && !safeForceExtralegalAuxilio;
  const effectiveAuxilioMonth = auxilioAutoDropped ? 0 : safeAuxilio;
  const auxilioTransporteDia = effectiveAuxilioMonth / 30;
  const salaryDay = safeSalary / 30;
  const salaryHour = safeSalary / horasMensuales;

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
    legalReferenceDate
  );
  const salarioTotal = baseSalarial - deductions.totalDeducciones + pagoDiasTransporte;

  return {
    periodType: safePeriodType,
    inputMode: safeInputMode,
    contractType: 'tiempo_completo',
    dailySalary: salaryDay,
    minDailyLegal,
    belowMinDailyWage: false,
    workedDaysInPeriod: hoursSummary.workedDaysCount,
    ordinaryWorkedDaysInPeriod: hoursSummary.ordinaryWorkedDaysCount,
    includeProportionalSundayRest: false,
    pagoDescansoDominical: 0,
    hasSubsidizedOrBeneficiaryHealth: false,
    monthlyWorkedDays: deductions.diasCotizados,
    monthlyWorkedDaysProjected: deductions.diasCotizados,
    monthlyWorkedDaysIsOverride: false,
    monthlySalaryEquivalent: deductions.monthlyEquivalentIbc,
    socialSecurityScheme: 'standard',
    contributivoReason: null,
    periodPilaRatio: 1,
    partTimeBracket: null,
    monthlyPila: null,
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
    ibcFloored: deductions.ibcFloored,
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
    belowMinMonthlyWage,
    crossesYearBoundary,
    exceedsTwoSmmlv,
    forceExtralegalAuxilio: safeForceExtralegalAuxilio,
    auxilioAutoDropped,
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
