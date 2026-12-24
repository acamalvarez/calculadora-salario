export {
  addDays,
  moveToNextMonday,
  convertInputDate,
  convertDate,
  getIsoWeekKey,
  resolveSafeDate,
  getEasterSunday,
  getColombianHolidaysMap,
  getColombianHolidays,
  getHolidayName,
  normalizeRestDayOfWeek,
  esDiaDescansoObligatorio,
  esDomingo,
} from './payroll/calendar.js';

export {
  LEGAL_VALUES_BY_YEAR,
  SMMLV_2026,
  AUXILIO_TRANSPORTE_2026,
  SMMLV_2027,
  AUXILIO_TRANSPORTE_2027,
  ARL_RISK_RATES,
  getLegalValuesForDate,
  getHorasSemanales,
  getHorasMensuales,
  getHorasOrdinariasDia,
  getNightStartHour,
  esHoraNocturna,
  getRecargoDominical,
  getCostHours,
  getFspRate,
  is2027HealthReformActive,
  getEmployeeHealthRate,
} from './payroll/legalRules.js';

export {
  PERIOD_TYPES,
  PERIOD_META,
  PERIOD_STRATEGIES,
  normalizePeriodType,
  snapDateToPeriodStart,
  getInitialPeriodDate,
  getInitialQuincenaDate,
  getDiasPeriodo,
  getDiasQuincena,
  buildPeriodDates,
  buildQuincenaDates,
  getAdjacentPeriodDate,
  getAdjacentQuincenaDate,
} from './payroll/periods.js';

export {
  SLOT_MINUTES,
  SLOT_HOURS,
  HALF_HOUR_OPTIONS,
  LUNCH_OPTIONS,
  PRESET_DEFAULTS,
  EMPTY_NOVEDADES,
  roundToHalf,
  normalizeHalfHour,
  formatHalfHour,
  formatHours,
  getElapsedHours,
  crossesMidnight,
  getNetWorkedHours,
  isOvertimeType,
  buildInitialDays,
  listWorkedSlots,
  classifySlots,
  applyRotational2x2x2,
  buildDaysForPreset,
  clampNovedades,
  applyPresetToDays,
  toggleRestDays,
  toggleSaturdays,
  copyDayScheduleToWorked,
  clearAllDays,
} from './payroll/shifts.js';

export { calculatePayroll } from './payroll/calculator.js';

export { calculateBenefitsAndEmployerCost } from './payroll/employerCost.js';

export {
  HOUR_CATEGORY_LABELS,
  formatCOPInput,
  parseCOPInput,
  formatCOP,
  formatSignedCOP,
  formatSignedHours,
  formatPercent,
  buildPlainTextSummary,
} from './payroll/formatting.js';
