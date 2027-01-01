import test from 'node:test';
import assert from 'node:assert/strict';

import { esDiaDescansoObligatorio, getColombianHolidays } from '../src/lib/payroll/calendar.js';
import {
  ARL_RISK_RATES,
  SMMLV_2026,
  getCostHours,
  getFspRate,
  getEmployeeHealthRate,
} from '../src/lib/payroll/legalRules.js';
import { PERIOD_STRATEGIES, PERIOD_TYPES, snapDateToPeriodStart } from '../src/lib/payroll/periods.js';
import {
  PRESET_DEFAULTS,
  EMPTY_NOVEDADES,
  buildDaysForPreset,
  clampNovedades,
  applyPresetToDays,
  toggleRestDays,
  toggleSaturdays,
  copyDayScheduleToWorked,
  clearAllDays,
} from '../src/lib/payroll/shifts.js';
import { calculatePayroll } from '../src/lib/payroll/calculator.js';
import { calculateBenefitsAndEmployerCost } from '../src/lib/payroll/employerCost.js';
import {
  formatCOP,
  formatSignedCOP,
  formatSignedHours,
  formatPercent,
} from '../src/lib/payroll/formatting.js';
import {
  PRESET_DEFAULTS as STORAGE_PRESET_DEFAULTS,
  EMPTY_NOVEDADES as STORAGE_EMPTY_NOVEDADES,
  buildDaysForPreset as storageBuildDaysForPreset,
} from '../src/lib/storage.js';

test('all payroll submodules can be imported directly and stay wired properly', () => {
  assert.equal(getColombianHolidays(2026).size, 19);
  assert.equal(esDiaDescansoObligatorio(new Date(2026, 7, 2), 0), true);
  assert.ok(ARL_RISK_RATES[1]);
  assert.equal(getCostHours(new Date(2026, 7, 1)).dominical_diurna, 1.9);
  assert.equal(getFspRate(SMMLV_2026 * 4, SMMLV_2026), 0.01);
  assert.equal(getEmployeeHealthRate(SMMLV_2026 * 2, SMMLV_2026, new Date(2027, 0, 1)), 0.04);
  assert.equal(snapDateToPeriodStart('2026-08-20', 'quincenal'), '2026-08-16');

  const days = buildDaysForPreset('2026-08-01', 'morning', {
    periodType: 'quincenal',
    skipRestDays: true,
    skipSaturdays: false,
  });
  const payroll = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days,
    periodType: 'quincenal',
  });
  const employer = calculateBenefitsAndEmployerCost(payroll);
  assert.ok(payroll.salarioTotal > 0);
  assert.ok(employer.costoTotalEmpresa > payroll.totalDevengado);

  // Backward-compatible re-exports from storage.js point to the same source of truth
  assert.strictEqual(STORAGE_PRESET_DEFAULTS, PRESET_DEFAULTS);
  assert.strictEqual(STORAGE_EMPTY_NOVEDADES, EMPTY_NOVEDADES);
  assert.strictEqual(storageBuildDaysForPreset, buildDaysForPreset);
});

test('PERIOD_STRATEGIES defines the full strategy contract for every period type', () => {
  for (const periodType of PERIOD_TYPES) {
    const strategy = PERIOD_STRATEGIES[periodType];
    assert.ok(strategy, `Missing strategy for ${periodType}`);
    assert.equal(typeof strategy.snapStart, 'function');
    assert.equal(typeof strategy.getCommercialDays, 'function');
    assert.equal(typeof strategy.buildDates, 'function');
    assert.equal(typeof strategy.stepDate, 'function');
  }
});

test('clampNovedades caps sequential novedad entries within maxDays', () => {
  assert.deepEqual(
    clampNovedades(
      {
        ausenciaNoRemunerada: 6,
        incapacidadEps: 5,
        incapacidadArl: 4,
        vacaciones: 3,
      },
      10
    ),
    {
      ausenciaNoRemunerada: 6,
      incapacidadEps: 4,
      incapacidadArl: 0,
      vacaciones: 0,
    }
  );

  assert.deepEqual(
    clampNovedades({ ausenciaNoRemunerada: -2, incapacidadEps: 2.9 }, 5),
    {
      ausenciaNoRemunerada: 0,
      incapacidadEps: 2,
      incapacidadArl: 0,
      vacaciones: 0,
    }
  );

  assert.deepEqual(clampNovedades(null, 0), EMPTY_NOVEDADES);
});

test('applyPresetToDays handles office, dynamic-end, and rotational presets', () => {
  const baseDays = buildDaysForPreset('2026-08-01', 'morning', {
    periodType: 'semanal',
    skipRestDays: true,
    skipSaturdays: false,
  });

  // 2026-08-01 is Saturday, 2026-08-02 is Sunday
  const officeDays = applyPresetToDays(
    baseDays,
    { startHour: 8, endHour: 17, lunchHours: 1, forceSkipSaturdays: true },
    { skipRestDays: true, skipSaturdays: false }
  );
  assert.equal(officeDays[0].worked, false); // Saturday skipped
  assert.equal(officeDays[1].worked, false); // Sunday skipped
  assert.equal(officeDays[2].worked, true); // Monday
  assert.equal(officeDays[2].startHour, 8);
  assert.equal(officeDays[2].endHour, 17);
  assert.equal(officeDays[2].numHours, 8);

  const afternoonDays = applyPresetToDays(
    baseDays,
    { startHour: 14, endHour: null, lunchHours: 0, forceSkipSaturdays: false },
    { skipRestDays: true, skipSaturdays: false }
  );
  // After 2026-07-15, 6-day ordinary jornada is 7 h -> 14:00 to 21:00
  assert.equal(afternoonDays[2].endHour, 21);
  assert.equal(afternoonDays[2].numHours, 7);

  const rotationalDays = applyPresetToDays(baseDays, { isRotational: true });
  assert.deepEqual(
    rotationalDays.slice(0, 6).map((d) => [d.worked, d.startHour, d.endHour, d.numHours]),
    [
      [true, 6, 18, 12],
      [true, 6, 18, 12],
      [true, 18, 6, 12],
      [true, 18, 6, 12],
      [false, 6, 18, 0],
      [false, 6, 18, 0],
    ]
  );
});

test('toggleRestDays and toggleSaturdays update worked flags and end hours consistently', () => {
  // 2026-08-01 is Saturday, 2026-08-02 is Sunday
  const baseDays = buildDaysForPreset('2026-08-01', 'morning', {
    periodType: 'semanal',
    skipRestDays: true,
    skipSaturdays: false,
  });

  const workRestDays = toggleRestDays(baseDays, false, { skipSaturdays: false });
  assert.equal(workRestDays[1].worked, true); // Sunday now worked
  assert.equal(workRestDays[1].numHours, 7);

  const skipRestKeepSatOff = toggleRestDays(workRestDays, true, { skipSaturdays: true });
  assert.equal(skipRestKeepSatOff[1].worked, false);

  const fiveDayMorning = toggleSaturdays(baseDays, true, {
    skipRestDays: true,
    activePreset: 'morning',
  });
  assert.equal(fiveDayMorning[0].worked, false); // Saturday off
  assert.equal(fiveDayMorning[2].endHour, 14); // 6 + 8 h/day on 5-day week
  assert.equal(fiveDayMorning[2].numHours, 8);

  const officeDays = buildDaysForPreset('2026-08-01', 'office', {
    periodType: 'semanal',
    skipRestDays: true,
    skipSaturdays: true,
  });
  const backToSixDay = toggleSaturdays(officeDays, false, {
    skipRestDays: true,
    activePreset: 'office',
  });
  assert.equal(backToSixDay[0].worked, true); // Saturday worked again
  assert.equal(backToSixDay[2].endHour, 16); // 8 + 7 + 1 lunch
  assert.equal(backToSixDay[2].numHours, 7);
});

test('copyDayScheduleToWorked and clearAllDays mutate immutably', () => {
  const days = buildDaysForPreset('2026-08-01', 'morning', {
    periodType: 'semanal',
    skipRestDays: true,
    skipSaturdays: false,
  });
  const custom = days.map((d, i) =>
    i === 0 ? { ...d, startHour: 9, endHour: 18, lunchHours: 1, numHours: 8 } : d
  );

  const copied = copyDayScheduleToWorked(custom, 0);
  assert.equal(copied[0].startHour, 9);
  assert.equal(copied[1].worked, false); // Sunday remains untouched
  assert.equal(copied[1].startHour, 6);
  assert.equal(copied[2].startHour, 9);
  assert.equal(copied[2].endHour, 18);
  assert.equal(copied[2].lunchHours, 1);
  assert.equal(copied[2].numHours, 8);

  // Out-of-bounds source index returns original reference
  assert.strictEqual(copyDayScheduleToWorked(custom, 99), custom);

  const cleared = clearAllDays(copied);
  assert.ok(cleared.every((d) => d.worked === false && d.numHours === 0));
  assert.equal(copied[2].worked, true); // Original array unchanged
});

test('formatting helpers format signed COP, signed hours, and percentages', () => {
  assert.equal(formatSignedCOP(0), formatCOP(0));
  assert.equal(formatSignedCOP(0.4), formatCOP(0));
  assert.equal(formatSignedCOP(150000), `+${formatCOP(150000)}`);
  assert.equal(formatSignedCOP(-150000), `-${formatCOP(150000)}`);
  assert.equal(formatSignedCOP(NaN), formatCOP(0));

  assert.equal(formatSignedHours(0), '0 h');
  assert.equal(formatSignedHours(0.005), '0 h');
  assert.equal(formatSignedHours(2.5), '+2.5 h');
  assert.equal(formatSignedHours(-4), '-4 h');

  assert.equal(formatPercent(0.045), '4,5%');
  assert.equal(formatPercent(0.00522, 3), '0,522%');
  assert.equal(formatPercent(undefined), '0,0%');
});

test('totals mode helpers preserve free decimals, sanitize typing, and clamp invalid inputs', async () => {
  const {
    EMPTY_MANUAL_HOURS,
    MANUAL_HOUR_KEYS,
    normalizeInputMode,
    parseManualHourValue,
    sanitizeManualHourInput,
    normalizeManualHours,
    formatHours,
  } = await import('../src/lib/payroll/shifts.js');

  assert.equal(MANUAL_HOUR_KEYS.length, 7);
  assert.equal(normalizeInputMode('totals'), 'totals');
  assert.equal(normalizeInputMode('daily'), 'daily');
  assert.equal(normalizeInputMode('unknown'), 'daily');

  assert.equal(parseManualHourValue('1,5'), 1.5);
  assert.equal(parseManualHourValue('2.25'), 2.25);
  assert.equal(parseManualHourValue('0.759'), 0.76);
  assert.equal(parseManualHourValue('-3'), 0);
  assert.equal(parseManualHourValue('abc'), 0);
  assert.equal(parseManualHourValue(''), 0);
  assert.equal(parseManualHourValue(NaN), 0);

  assert.equal(sanitizeManualHourInput('1,256'), '1,25');
  assert.equal(sanitizeManualHourInput('2.3.4'), '2.34');
  assert.equal(sanitizeManualHourInput('-5a.5'), '5.5');
  assert.equal(sanitizeManualHourInput('1.'), '1.');
  assert.equal(sanitizeManualHourInput(''), '');

  assert.deepEqual(normalizeManualHours(null), EMPTY_MANUAL_HOURS);
  assert.deepEqual(
    normalizeManualHours({ extra_diurna: '1,25', dominical_nocturna: -4 }),
    { ...EMPTY_MANUAL_HOURS, extra_diurna: 1.25 }
  );

  assert.equal(formatHours(0), '0');
  assert.equal(formatHours(4), '4');
  assert.equal(formatHours(2.5), '2.5');
  assert.equal(formatHours(1.25), '1.25');
  assert.equal(formatHours(7.5000001), '7.5');
});

test('part-time legal helpers and weekday presets work across 2026 and 2027 SMMLV', async () => {
  const {
    CONTRACT_TYPES,
    SMMLV_2027,
    normalizeContractType,
    getPartTimeWeeklyBracket,
    getPeriodMonthlyFactor,
  } = await import('../src/lib/payroll/legalRules.js');
  const { applyPartTimeDaysPerWeek } = await import('../src/lib/payroll/shifts.js');

  assert.deepEqual(CONTRACT_TYPES, ['tiempo_completo', 'por_dias']);
  assert.equal(normalizeContractType('por_dias'), 'por_dias');
  assert.equal(normalizeContractType('tiempo_completo'), 'tiempo_completo');
  assert.equal(normalizeContractType('other'), 'tiempo_completo');

  assert.equal(getPeriodMonthlyFactor('semanal'), 4);
  assert.equal(getPeriodMonthlyFactor('decadal'), 3);
  assert.equal(getPeriodMonthlyFactor('quincenal'), 2);
  assert.equal(getPeriodMonthlyFactor('mensual'), 1);

  assert.equal(getPartTimeWeeklyBracket(0, SMMLV_2026).weeks, 0);
  assert.equal(getPartTimeWeeklyBracket(0, SMMLV_2026).ibc, 0);
  assert.equal(getPartTimeWeeklyBracket(1, SMMLV_2026).weeks, 1);
  assert.equal(Math.round(getPartTimeWeeklyBracket(4, SMMLV_2026).ibc), Math.round(SMMLV_2026 / 4));
  assert.equal(getPartTimeWeeklyBracket(7, SMMLV_2026).weeks, 1);
  assert.equal(getPartTimeWeeklyBracket(8, SMMLV_2026).weeks, 2);
  assert.equal(Math.round(getPartTimeWeeklyBracket(14, SMMLV_2026).ibc), Math.round(SMMLV_2026 / 2));
  assert.equal(getPartTimeWeeklyBracket(15, SMMLV_2026).weeks, 3);
  assert.equal(Math.round(getPartTimeWeeklyBracket(21, SMMLV_2026).ibc), Math.round((SMMLV_2026 * 3) / 4));
  assert.equal(getPartTimeWeeklyBracket(22, SMMLV_2026).weeks, 4);
  assert.equal(getPartTimeWeeklyBracket(29, SMMLV_2027).ibc, SMMLV_2027);

  // Mon Aug 3 – Sun Aug 9, 2026 (Fri Aug 7 is Batalla de Boyacá holiday)
  const weekDays = buildDaysForPreset('2026-08-03', 'morning', {
    periodType: 'semanal',
    skipRestDays: true,
    skipSaturdays: false,
  });
  const oneDay = applyPartTimeDaysPerWeek(weekDays, 1);
  assert.equal(oneDay.filter((d) => d.worked).length, 1);
  assert.equal(oneDay.find((d) => d.worked).dayOfWeek, 3); // Wed
  assert.equal(oneDay.find((d) => d.worked).numHours, 8);

  const twoDays = applyPartTimeDaysPerWeek(weekDays, 2);
  assert.deepEqual(
    twoDays.filter((d) => d.worked).map((d) => d.dayOfWeek),
    [2, 4]
  );

  // 3 days/week skips Fri Aug 7 holiday and fills a non-rest weekday in short 1-week view
  const threeDays = applyPartTimeDaysPerWeek(weekDays, 3);
  assert.equal(threeDays.filter((d) => d.worked).length, 3);
});
