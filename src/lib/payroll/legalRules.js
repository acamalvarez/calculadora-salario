import { convertDate, convertInputDate } from './calendar.js';

export const LEGAL_VALUES_BY_YEAR = {
  2015: { smmlv: 644350, auxilioTransporte: 74000 },
  2016: { smmlv: 689455, auxilioTransporte: 77700 },
  2017: { smmlv: 737717, auxilioTransporte: 83140 },
  2018: { smmlv: 781242, auxilioTransporte: 88211 },
  2019: { smmlv: 828116, auxilioTransporte: 97032 },
  2020: { smmlv: 877803, auxilioTransporte: 102854 },
  2021: { smmlv: 908526, auxilioTransporte: 106454 },
  2022: { smmlv: 1000000, auxilioTransporte: 117172 },
  2023: { smmlv: 1160000, auxilioTransporte: 140606 },
  2024: { smmlv: 1300000, auxilioTransporte: 162000 },
  2025: { smmlv: 1423500, auxilioTransporte: 200000 },
  2026: { smmlv: 1750905, auxilioTransporte: 249095 },
  2027: { smmlv: 1927746, auxilioTransporte: 294254 },
};

export const SMMLV_2026 = LEGAL_VALUES_BY_YEAR[2026].smmlv;
export const AUXILIO_TRANSPORTE_2026 = LEGAL_VALUES_BY_YEAR[2026].auxilioTransporte;
export const SMMLV_2027 = LEGAL_VALUES_BY_YEAR[2027].smmlv;
export const AUXILIO_TRANSPORTE_2027 = LEGAL_VALUES_BY_YEAR[2027].auxilioTransporte;

export const ARL_RISK_RATES = {
  1: { label: 'Riesgo I (0,522%)', rate: 0.00522 },
  2: { label: 'Riesgo II (1,044%)', rate: 0.01044 },
  3: { label: 'Riesgo III (2,436%)', rate: 0.02436 },
  4: { label: 'Riesgo IV (4,350%)', rate: 0.0435 },
  5: { label: 'Riesgo V (6,960%)', rate: 0.0696 },
};

// Reducción gradual de jornada laboral (Ley 2101 de 2021)
const WORK_HOURS_SCHEDULE = [
  { from: '2026-07-15', weekly: 42, monthly: 210, sixDayOrdinary: 7 },
  { from: '2025-07-15', weekly: 44, monthly: 220, sixDayOrdinary: 8 },
  { from: '2024-07-15', weekly: 46, monthly: 230, sixDayOrdinary: 8 },
  { from: '2023-07-15', weekly: 47, monthly: 235, sixDayOrdinary: 8 },
  { from: '0000-01-01', weekly: 48, monthly: 240, sixDayOrdinary: 8 },
];

// Inicio de jornada nocturna: 22:00 (Ley 789/2002) → 21:00 (Ley 1846/2017) → 19:00 (Ley 2466/2025)
const NIGHT_START_SCHEDULE = [
  { from: '2025-12-25', hour: 19 },
  { from: '2017-07-18', hour: 21 },
  { from: '0000-01-01', hour: 22 },
];

// Incremento gradual del recargo dominical y festivo (Ley 2466 de 2025)
const RECARGO_DOMINICAL_SCHEDULE = [
  { from: '2027-07-01', rate: 1.0 },
  { from: '2026-07-01', rate: 0.9 },
  { from: '2025-07-01', rate: 0.8 },
  { from: '0000-01-01', rate: 0.75 },
];

// Fondo de Solidaridad Pensional (Ley 100 de 1993 Art. 27 / Ley 797 de 2003 Art. 8 / Decreto 510 de 2003 Art. 5)
const FSP_BRACKETS = [
  { maxRatio: 4, inclusive: false, rate: 0 },
  { maxRatio: 16, inclusive: false, rate: 0.01 },
  { maxRatio: 17, inclusive: true, rate: 0.012 },
  { maxRatio: 18, inclusive: true, rate: 0.014 },
  { maxRatio: 19, inclusive: true, rate: 0.016 },
  { maxRatio: 20, inclusive: true, rate: 0.018 },
  { maxRatio: Infinity, inclusive: true, rate: 0.02 },
];

// Cotización progresiva a salud del empleado dependiente desde 2027 (Ley de Rescate Económico Art. 25)
const HEALTH_2027_BRACKETS = [
  { maxRatio: 3, rate: 0.04 },
  { maxRatio: 4, rate: 0.045 },
  { maxRatio: 10, rate: 0.055 },
  { maxRatio: 20, rate: 0.06 },
  { maxRatio: Infinity, rate: 0.065 },
];

function resolveScheduleEntry(schedule, date) {
  const dateStr = convertDate(date);
  return schedule.find((entry) => dateStr >= entry.from) || schedule[schedule.length - 1];
}

export const LEGAL_VALUES_YEARS = Object.keys(LEGAL_VALUES_BY_YEAR)
  .map(Number)
  .sort((a, b) => a - b);
export const LEGAL_VALUES_MIN_YEAR = LEGAL_VALUES_YEARS[0];
export const LEGAL_VALUES_MAX_YEAR = LEGAL_VALUES_YEARS[LEGAL_VALUES_YEARS.length - 1];

export function getLegalValuesForDate(date = new Date()) {
  const year = date instanceof Date ? date.getFullYear() : Number(date);
  const safeYear = Number.isFinite(year) ? year : LEGAL_VALUES_MAX_YEAR;
  const clampedYear = Math.min(Math.max(safeYear, LEGAL_VALUES_MIN_YEAR), LEGAL_VALUES_MAX_YEAR);
  return {
    year: clampedYear,
    requestedYear: safeYear,
    isClamped: safeYear !== clampedYear,
    ...LEGAL_VALUES_BY_YEAR[clampedYear],
  };
}

function isEmptyWageField(value) {
  return value === '' || value === null || value === undefined;
}

export function syncLegalWagesForYearChange({
  prevLegal,
  nextLegal,
  salaryMonth,
  auxilioTransporte,
  dailySalary,
  fillEmpty = false,
}) {
  if (!prevLegal || !nextLegal || prevLegal.year === nextLegal.year) {
    return { salaryMonth, auxilioTransporte, dailySalary, changed: false };
  }

  const prevMinDaily = Math.round(prevLegal.smmlv / 30);
  const nextMinDaily = Math.round(nextLegal.smmlv / 30);

  let nextSalaryMonth = salaryMonth;
  let nextAuxilio = auxilioTransporte;
  let nextDailySalary = dailySalary;
  let changed = false;

  if (
    parseFloat(salaryMonth) === prevLegal.smmlv ||
    (fillEmpty && isEmptyWageField(salaryMonth))
  ) {
    const candidate = String(nextLegal.smmlv);
    if (nextSalaryMonth !== candidate) {
      nextSalaryMonth = candidate;
      changed = true;
    }
  }

  if (parseFloat(auxilioTransporte) === prevLegal.auxilioTransporte) {
    const candidate = String(nextLegal.auxilioTransporte);
    if (nextAuxilio !== candidate) {
      nextAuxilio = candidate;
      changed = true;
    }
  }

  if (
    parseFloat(dailySalary) === prevMinDaily ||
    (fillEmpty && isEmptyWageField(dailySalary))
  ) {
    const candidate = String(nextMinDaily);
    if (nextDailySalary !== candidate) {
      nextDailySalary = candidate;
      changed = true;
    }
  }

  return {
    salaryMonth: nextSalaryMonth,
    auxilioTransporte: nextAuxilio,
    dailySalary: nextDailySalary,
    changed,
  };
}

// Jornada máxima semanal según reducción gradual (Ley 2101 de 2021)
export function getHorasSemanales(date) {
  return resolveScheduleEntry(WORK_HOURS_SCHEDULE, date).weekly;
}

// Divisor mensual según reducción gradual de jornada (Ley 2101 de 2021)
export function getHorasMensuales(date) {
  return resolveScheduleEntry(WORK_HOURS_SCHEDULE, date).monthly;
}

// Jornada diaria ordinaria base según Ley 2101 de 2021 y distribución semanal (CST Art. 161)
// En semana de 6 días (L–S): 8 h hasta 14 jul 2026, 7 h desde 15 jul 2026 (6 × 7 = 42 h/sem).
// En semana de 5 días (L–V): 8 h/día estándar (5 × 8 = 40 h/sem) o hasta 9 h/día con jornada flexible (máx. 42 h/sem).
export function getHorasOrdinariasDia(date, workWeekDays = 6, flexibleSchedule = false) {
  if (workWeekDays === 5) {
    return flexibleSchedule ? 9 : 8;
  }
  return resolveScheduleEntry(WORK_HOURS_SCHEDULE, date).sixDayOrdinary;
}

// Inicio de jornada nocturna: 22:00 (Ley 789/2002) → 21:00 (Ley 1846/2017) → 19:00 (Ley 2466/2025)
export function getNightStartHour(date) {
  return resolveScheduleEntry(NIGHT_START_SCHEDULE, date).hour;
}

// Jornada nocturna según CST Art. 160 / Ley 2466 de 2025
export function esHoraNocturna(date) {
  const hour = date.getHours();
  const inicioNoche = getNightStartHour(date);
  return hour >= inicioNoche || hour < 6;
}

export function getRecargoDominical(date) {
  return resolveScheduleEntry(RECARGO_DOMINICAL_SCHEDULE, date).rate;
}

// Factores de recargo según CST / Ley 2466 de 2025
export function getCostHours(date) {
  const recargoDominical = getRecargoDominical(date);

  return {
    ordinaria: 1,
    extra_diurna: 1.25,
    recargo_nocturno: 0.35,
    extra_nocturna: 1.75,
    dominical_diurna: +(1 + recargoDominical).toFixed(2),
    extra_dominical_diurna: +(1 + recargoDominical + 0.25).toFixed(2),
    dominical_nocturna: +(1 + recargoDominical + 0.35).toFixed(2),
    extra_dominical_nocturna: +(1 + recargoDominical + 0.75).toFixed(2),
  };
}

// Fondo de Solidaridad Pensional (Ley 100 de 1993 Art. 27 / Ley 797 de 2003 Art. 8 / Decreto 510 de 2003 Art. 5)
export function getFspRate(monthlyIbc, smmlv) {
  if (!Number.isFinite(monthlyIbc) || !Number.isFinite(smmlv) || smmlv <= 0) return 0;
  const ratio = monthlyIbc / smmlv;
  const eps = 1e-9;
  const bracket = FSP_BRACKETS.find((entry) =>
    entry.inclusive ? ratio <= entry.maxRatio + eps : ratio < entry.maxRatio - eps
  );
  return bracket ? bracket.rate : 0.02;
}

// Ley de Rescate Económico (reforma tributaria 2026, Arts. 23 y 25 · vigencia prevista 1 ene 2027)
export function is2027HealthReformActive(date = new Date()) {
  const dateObj = date instanceof Date ? date : convertInputDate(String(date));
  return convertDate(dateObj) >= '2027-01-01';
}

// Cotización a salud del empleado dependiente (Art. 204 Ley 100/1993):
// 4% fijo hasta 2026; desde 2027 tarifa progresiva (4% a 6,5%) sobre todo el IBC según SMMLV.
export function getEmployeeHealthRate(monthlyIbc, smmlv, date = new Date()) {
  if (!is2027HealthReformActive(date)) return 0.04;
  if (!Number.isFinite(monthlyIbc) || !Number.isFinite(smmlv) || smmlv <= 0) return 0.04;
  const ratio = monthlyIbc / smmlv;
  const eps = 1e-9;
  const bracket = HEALTH_2027_BRACKETS.find((entry) => ratio <= entry.maxRatio + eps);
  return bracket ? bracket.rate : 0.065;
}

export const CONTRACT_TYPES = ['tiempo_completo', 'por_dias'];

export function normalizeContractType(value) {
  return value === 'por_dias' ? 'por_dias' : 'tiempo_completo';
}

// Cotización por semanas para trabajadores dependientes de tiempo parcial
// (Decreto 1072 de 2015 Art. 2.2.1.6.4.6 / Decreto 2616 de 2013 Art. 6 / Ley 2466 de 2025 Circular 093 de 2025)
export const PART_TIME_WEEKLY_BRACKETS = [
  { minDays: 1, maxDays: 7, weeks: 1, fraction: 0.25, label: '1 a 7 días · 1 semana (1/4 SMMLV)' },
  { minDays: 8, maxDays: 14, weeks: 2, fraction: 0.5, label: '8 a 14 días · 2 semanas (2/4 SMMLV)' },
  { minDays: 15, maxDays: 21, weeks: 3, fraction: 0.75, label: '15 a 21 días · 3 semanas (3/4 SMMLV)' },
  { minDays: 22, maxDays: 29, weeks: 4, fraction: 1, label: '22 a 29 días · 4 semanas (1 SMMLV)' },
];

export function getPartTimeWeeklyBracket(monthlyWorkedDays, smmlv) {
  const days = Math.max(0, Math.floor(Number(monthlyWorkedDays) || 0));
  const safeSmmlv = Number.isFinite(smmlv) && smmlv > 0 ? smmlv : 0;
  if (days <= 0) {
    return { days: 0, weeks: 0, fraction: 0, ibc: 0, label: 'Sin días laborados' };
  }
  const bracket =
    PART_TIME_WEEKLY_BRACKETS.find((entry) => days >= entry.minDays && days <= entry.maxDays) ||
    PART_TIME_WEEKLY_BRACKETS[PART_TIME_WEEKLY_BRACKETS.length - 1];
  return {
    days,
    weeks: bracket.weeks,
    fraction: bracket.fraction,
    ibc: safeSmmlv * bracket.fraction,
    label: bracket.label,
  };
}

export function getPeriodMonthlyFactor(periodType) {
  if (periodType === 'semanal') return 4;
  if (periodType === 'decadal') return 3;
  if (periodType === 'quincenal') return 2;
  return 1;
}
