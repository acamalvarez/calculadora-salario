export {
  WEEKDAY_REST_OPTIONS,
  getWeekdayRestOption,
  SHIFT_PATTERNS,
  SHIFT_PATTERN_MAP,
  QUICK_COMPARISONS,
  createScenarioFromPattern,
} from './optimizer/patterns.js';

export {
  normalizeYearMonth,
  buildScenarioDays,
  applyScenarioToPeriodDays,
} from './optimizer/scenarioBuilder.js';

export {
  COMPARISON_INSIGHT_RULES,
  simulateMonthlyPattern,
  compareMonthlyScenarios,
  getBenchmarkMonthOptions,
} from './optimizer/simulator.js';

export {
  formatYearMonthLabel,
  describeScenarioSchedule,
  buildComparisonSummary,
} from './optimizer/summary.js';
