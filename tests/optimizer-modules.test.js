import test from 'node:test';
import assert from 'node:assert/strict';

import * as optimizerFacade from '../src/lib/optimizer.js';
import {
  WEEKDAY_REST_OPTIONS,
  getWeekdayRestOption,
  SHIFT_PATTERNS,
  SHIFT_PATTERN_MAP,
  QUICK_COMPARISONS,
  createScenarioFromPattern,
} from '../src/lib/optimizer/patterns.js';
import {
  normalizeYearMonth,
  buildScenarioDays,
  applyScenarioToPeriodDays,
} from '../src/lib/optimizer/scenarioBuilder.js';
import {
  COMPARISON_INSIGHT_RULES,
  simulateMonthlyPattern,
  compareMonthlyScenarios,
  getBenchmarkMonthOptions,
} from '../src/lib/optimizer/simulator.js';
import {
  formatYearMonthLabel,
  describeScenarioSchedule,
  buildComparisonSummary,
} from '../src/lib/optimizer/summary.js';
import {
  STORAGE_KEY,
  EMPTY_NOVEDADES,
  saveStateToStorage,
  loadStateFromStorage,
} from '../src/lib/storage.js';
import { SMMLV_2026 } from '../src/lib/payroll/legalRules.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

test('optimizer facade re-exports all submodule symbols with exact identity', () => {
  assert.strictEqual(optimizerFacade.WEEKDAY_REST_OPTIONS, WEEKDAY_REST_OPTIONS);
  assert.strictEqual(optimizerFacade.getWeekdayRestOption, getWeekdayRestOption);
  assert.strictEqual(optimizerFacade.SHIFT_PATTERNS, SHIFT_PATTERNS);
  assert.strictEqual(optimizerFacade.SHIFT_PATTERN_MAP, SHIFT_PATTERN_MAP);
  assert.strictEqual(optimizerFacade.QUICK_COMPARISONS, QUICK_COMPARISONS);
  assert.strictEqual(optimizerFacade.createScenarioFromPattern, createScenarioFromPattern);
  assert.strictEqual(optimizerFacade.normalizeYearMonth, normalizeYearMonth);
  assert.strictEqual(optimizerFacade.buildScenarioDays, buildScenarioDays);
  assert.strictEqual(optimizerFacade.applyScenarioToPeriodDays, applyScenarioToPeriodDays);
  assert.strictEqual(optimizerFacade.COMPARISON_INSIGHT_RULES, COMPARISON_INSIGHT_RULES);
  assert.strictEqual(optimizerFacade.simulateMonthlyPattern, simulateMonthlyPattern);
  assert.strictEqual(optimizerFacade.compareMonthlyScenarios, compareMonthlyScenarios);
  assert.strictEqual(optimizerFacade.getBenchmarkMonthOptions, getBenchmarkMonthOptions);
  assert.strictEqual(optimizerFacade.formatYearMonthLabel, formatYearMonthLabel);
  assert.strictEqual(optimizerFacade.describeScenarioSchedule, describeScenarioSchedule);
  assert.strictEqual(optimizerFacade.buildComparisonSummary, buildComparisonSummary);
});

test('buildScenarioDays and applyScenarioToPeriodDays produce identical days across scenario types', () => {
  const patternIds = [
    'l_s_6x7',
    'l_v_flex_42',
    'sunday_work_sun_rest',
    'sunday_work_weekday_rest',
    'rotational_2x2x2',
  ];

  for (const patternId of patternIds) {
    const scenario = createScenarioFromPattern(patternId);
    const built = buildScenarioDays('2026-08', scenario);
    const applied = applyScenarioToPeriodDays('2026-08-01', 'mensual', scenario);

    assert.deepEqual(applied.days, built.days, `Mismatch in days for ${patternId}`);
    assert.equal(applied.flexibleSchedule, built.flexibleSchedule, `Mismatch in flexibleSchedule for ${patternId}`);
    assert.equal(
      applied.mandatoryRestDayOfWeek,
      built.mandatoryRestDayOfWeek,
      `Mismatch in mandatoryRestDayOfWeek for ${patternId}`
    );
    assert.equal(
      applied.activePreset,
      patternId === 'rotational_2x2x2' ? 'rotational_2x2x2' : null,
      `Unexpected activePreset for ${patternId}`
    );
  }
});

test('COMPARISON_INSIGHT_RULES exposes declarative rules and evaluates positive/warning alerts', () => {
  assert.deepEqual(
    COMPARISON_INSIGHT_RULES.map((rule) => rule.id),
    ['marginal_2027', 'health_2027_bracket', 'fsp_threshold', 'overtime_cap']
  );

  const simBase = simulateMonthlyPattern({
    yearMonth: '2026-08',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    scenario: 'l_s_6x8_legacy',
  });
  const simProposed = simulateMonthlyPattern({
    yearMonth: '2026-08',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    scenario: 'l_s_6x7',
  });
  const comparison = compareMonthlyScenarios(simBase, simProposed);
  assert.equal(typeof buildComparisonSummary(simBase, simProposed, comparison), 'string');

  const fakeA = {
    exonerationMode: 'marginal_2027',
    employerExcessIbc: 500000,
    is2027HealthReform: true,
    saludRate: 0.055,
    fspRate: 0.01,
    hasOvertimeCapWarning: true,
  };
  const fakeB = {
    exonerationMode: 'full',
    employerExcessIbc: 0,
    is2027HealthReform: true,
    saludRate: 0.045,
    fspRate: 0,
    hasOvertimeCapWarning: false,
  };
  const flags = {
    avoids2027MarginalTax: true,
    triggers2027MarginalTax: false,
    avoidsHealthBracketJump: true,
    triggersHealthBracketJump: false,
    avoidsFsp: true,
    triggersFsp: false,
    resolvesOvertimeCap: true,
    triggersOvertimeCap: false,
  };
  const evaluated = COMPARISON_INSIGHT_RULES.map((rule) => rule.evaluate(fakeA, fakeB, flags));
  assert.deepEqual(
    evaluated.map((item) => item?.code),
    ['avoids_2027_marginal', 'avoids_health_jump', 'avoids_fsp', 'resolves_overtime_cap']
  );
  assert.ok(evaluated[1].text.includes('5,5%'));
  assert.ok(evaluated[1].text.includes('4,5%'));
});

test('saveStateToStorage and loadStateFromStorage work with an injected storage adapter', () => {
  const memory = createMemoryStorage();
  const sampleState = {
    salaryMonth: '2000000',
    startDate: '2026-08-01',
    days: [{ date: '2026-08-01', worked: true, startHour: 6, endHour: 13, lunchHours: 0, numHours: 7 }],
    novedades: { incapacidadEps: 2 },
  };

  saveStateToStorage(sampleState, memory);
  const loaded = loadStateFromStorage(memory);
  assert.ok(loaded);
  assert.equal(loaded.salaryMonth, '2000000');
  assert.equal(loaded.periodType, 'quincenal');
  assert.equal(loaded.mandatoryRestDayOfWeek, 0);
  assert.deepEqual(loaded.novedades, { ...EMPTY_NOVEDADES, incapacidadEps: 2 });

  // Corrupt JSON
  const corrupt = createMemoryStorage({ [STORAGE_KEY]: '{not-json' });
  assert.equal(loadStateFromStorage(corrupt), null);

  // Missing or invalid required fields
  const invalidDate = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({ startDate: '2026/08/01', days: [] }),
  });
  assert.equal(loadStateFromStorage(invalidDate), null);

  const invalidDays = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify({ startDate: '2026-08-01', days: 'nope' }),
  });
  assert.equal(loadStateFromStorage(invalidDays), null);

  // Storage throwing quota/security errors is swallowed cleanly
  const throwingStorage = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('quota exceeded');
    },
  };
  assert.doesNotThrow(() => saveStateToStorage(sampleState, throwingStorage));
  assert.equal(loadStateFromStorage(throwingStorage), null);
});

test('getBenchmarkMonthOptions deduplicates milestone yearMonth chips in Jan 2027 and Jul 2027', () => {
  const janOptions = getBenchmarkMonthOptions(new Date(2027, 0, 1));
  const janMonths = janOptions.map((item) => item.yearMonth);
  assert.equal(new Set(janMonths).size, janMonths.length);
  assert.deepEqual(janMonths, ['2027-01', '2027-07']);
  assert.ok(janOptions[0].label.includes('2027-01'));
  assert.ok(janOptions[0].label.includes('Reforma salud'));

  const julOptions = getBenchmarkMonthOptions(new Date(2027, 6, 1));
  const julMonths = julOptions.map((item) => item.yearMonth);
  assert.equal(new Set(julMonths).size, julMonths.length);
  assert.deepEqual(julMonths, ['2027-07', '2027-01']);
  assert.ok(julOptions[0].label.includes('2027-07'));
  assert.ok(julOptions[0].label.includes('Dominical 100%'));
});
