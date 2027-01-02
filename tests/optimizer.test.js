import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SMMLV_2026,
  AUXILIO_TRANSPORTE_2026,
  SMMLV_2027,
  esDiaDescansoObligatorio,
  esDomingo,
  buildInitialDays,
  calculatePayroll,
} from '../src/lib/payroll.js';
import {
  serializeStateToParams,
  deserializeStateFromParams,
} from '../src/lib/storage.js';
import {
  createScenarioFromPattern,
  buildScenarioDays,
  applyScenarioToPeriodDays,
  simulateMonthlyPattern,
  compareMonthlyScenarios,
  buildComparisonSummary,
} from '../src/lib/optimizer.js';

test('esDiaDescansoObligatorio respects agreed weekday rest day (CST Art. 179 Par. 1) and preserves national holidays', () => {
  // 2026-08-02 is Sunday, 2026-08-04 is Tuesday, 2026-08-07 is Friday (Batalla de Boyacá holiday)
  const sunday = new Date(2026, 7, 2);
  const tuesday = new Date(2026, 7, 4);
  const holiday = new Date(2026, 7, 7);

  // Default Sunday rest
  assert.equal(esDomingo(sunday), true);
  assert.equal(esDiaDescansoObligatorio(sunday, 0), true);
  assert.equal(esDiaDescansoObligatorio(tuesday, 0), false);
  assert.equal(esDiaDescansoObligatorio(holiday, 0), true);

  // Agreed Tuesday mandatory rest day (2)
  assert.equal(esDiaDescansoObligatorio(sunday, 2), false);
  assert.equal(esDiaDescansoObligatorio(tuesday, 2), true);
  assert.equal(esDiaDescansoObligatorio(holiday, 2), true);
});

test('calculatePayroll charges 0% Sunday surcharge on Sunday and 90% on agreed Tuesday when mandatoryRestDayOfWeek=2', () => {
  const days = [
    // Sunday worked 7h (ordinary when mandatory rest day is Tuesday)
    { date: '2026-08-02', worked: true, startHour: 7, endHour: 14, lunchHours: 0, numHours: 7 },
    // Tuesday worked 7h (mandatory rest day -> dominical_diurna 90% in Aug 2026)
    { date: '2026-08-04', worked: true, startHour: 7, endHour: 14, lunchHours: 0, numHours: 7 },
  ];

  const payroll = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    periodType: 'semanal',
    workWeekDays: 6,
    mandatoryRestDayOfWeek: 2,
  });

  assert.equal(payroll.mandatoryRestDayOfWeek, 2);
  assert.equal(payroll.sumTotalTipoHora.ordinaria, 7);
  assert.equal(payroll.sumTotalTipoHora.dominical_diurna, 7);
  assert.equal(payroll.dayBreakdowns['2026-08-02'].extraPay, 0);
  assert.ok(payroll.dayBreakdowns['2026-08-04'].extraPay > 0);
});

test('What-If optimizer: 6x8 legacy vs 6x7 standard saves significant monthly and team cost post-July 2026', () => {
  const simA = simulateMonthlyPattern({
    yearMonth: '2026-08',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('l_s_6x8_legacy'),
    headcount: 10,
  });
  const simB = simulateMonthlyPattern({
    yearMonth: '2026-08',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('l_s_6x7'),
    headcount: 10,
  });

  assert.equal(simA.payroll.horasSemanales, 42);
  assert.equal(simA.payroll.horasMensuales, 210);
  assert.ok(simA.overtimeHours > 0, '6x8 should generate daily overtime hours post-July 2026');
  assert.equal(simB.overtimeHours, 0, '6x7 should generate 0 overtime hours');

  const cmp = compareMonthlyScenarios(simA, simB);
  assert.equal(cmp.cheaperScenario, 'B');
  assert.ok(cmp.employerDiffMonth < -200000);
  assert.equal(Math.round(cmp.employerDiffTeam), Math.round(cmp.employerDiffMonth * 10));
  assert.equal(Math.round(cmp.employerDiffAnnual), Math.round(cmp.employerDiffTeam * 12));
});

test('What-If optimizer: shifting 14:00-21:00 to 12:00-19:00 eliminates Ley 2466 night surcharges with identical hours', () => {
  const simNight = simulateMonthlyPattern({
    yearMonth: '2026-09',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('afternoon_night'),
  });
  const simDay = simulateMonthlyPattern({
    yearMonth: '2026-09',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('afternoon_day'),
  });

  assert.equal(simNight.totalWorkedHours, simDay.totalWorkedHours);
  assert.equal(simNight.overtimeHours, 0);
  assert.equal(simDay.overtimeHours, 0);
  assert.ok(simNight.nightHours > 0);
  assert.equal(simDay.nightHours, 0);
  assert.equal(simDay.surchargesAndOvertime, 0);

  const cmp = compareMonthlyScenarios(simNight, simDay);
  assert.equal(cmp.cheaperScenario, 'B');
  assert.ok(cmp.employerDiffMonth < -150000);
});

test('What-If optimizer: agreeing Tuesday mandatory rest (Art. 179) removes Sunday surcharge for identical worked days', () => {
  const simSunRest = simulateMonthlyPattern({
    yearMonth: '2026-09',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('sunday_work_sun_rest'),
  });
  const simTueRest = simulateMonthlyPattern({
    yearMonth: '2026-09',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('sunday_work_weekday_rest'),
  });

  assert.equal(simSunRest.totalWorkedDays, simTueRest.totalWorkedDays);
  assert.equal(simSunRest.totalWorkedHours, simTueRest.totalWorkedHours);
  assert.ok(simSunRest.sundayHolidayHours >= 28, 'Should include 4 Sundays x 7h');
  assert.equal(simSunRest.payroll.compensatorio, 28);
  assert.equal(simSunRest.payroll.compensatorioMode, 'habitual');
  assert.equal(
    Math.round(simSunRest.basicAndTransport + simSunRest.surchargesAndOvertime),
    Math.round(simSunRest.employeeGrossPay)
  );
  assert.equal(simTueRest.sundayHolidayHours, 0);
  assert.equal(simTueRest.surchargesAndOvertime, 0);

  const cmp = compareMonthlyScenarios(simSunRest, simTueRest);
  assert.equal(cmp.cheaperScenario, 'B');
  // 28h * (SMMLV_2026 / 210) * 0.90 habitual surcharge + employer contributions & prestaciones ≈ -$281,942
  assert.ok(cmp.employerDiffMonth < -250000 && cmp.employerDiffMonth > -310000);
});

test('What-If optimizer: L-V Flexible 42 h (8.5h Mon-Thu + 8h Fri) generates zero overtime', () => {
  const simFlex = simulateMonthlyPattern({
    yearMonth: '2026-09',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('l_v_flex_42'),
  });

  assert.equal(simFlex.overtimeHours, 0);
  assert.equal(simFlex.hasOvertimeCapWarning, false);
  assert.equal(simFlex.surchargesAndOvertime, 0);
});

test('What-If optimizer detects 2027 3 SMMLV marginal employer tax & employee health bracket cliff', () => {
  // 2.9 SMMLV in 2027: clean 6x7 stays <= 3 SMMLV (full exoneration, 4% employee health),
  // whereas 6x8 overtime pushes monthly IBC > 3 SMMLV (marginal_2027 23% employer tax + 4.5% employee health).
  const salary = Math.round(SMMLV_2027 * 2.9);

  const simLegacy = simulateMonthlyPattern({
    yearMonth: '2027-02',
    salaryMonth: salary,
    auxilioTransporteMonth: 0,
    scenario: createScenarioFromPattern('l_s_6x8_legacy'),
    exonerated: true,
  });
  const simClean = simulateMonthlyPattern({
    yearMonth: '2027-02',
    salaryMonth: salary,
    auxilioTransporteMonth: 0,
    scenario: createScenarioFromPattern('l_s_6x7'),
    exonerated: true,
  });

  assert.equal(simLegacy.is2027HealthReform, true);
  assert.equal(simLegacy.exonerationMode, 'marginal_2027');
  assert.ok(simLegacy.employerExcessIbc > 0);
  assert.equal(simLegacy.saludRate, 0.045);

  assert.equal(simClean.exonerationMode, 'full');
  assert.equal(simClean.employerExcessIbc, 0);
  assert.equal(simClean.saludRate, 0.04);

  const cmp = compareMonthlyScenarios(simLegacy, simClean);
  assert.equal(cmp.avoids2027MarginalTax, true);
  assert.equal(cmp.avoidsHealthBracketJump, true);
  assert.ok(cmp.insights.some((i) => i.code === 'avoids_2027_marginal'));
  assert.ok(cmp.insights.some((i) => i.code === 'avoids_health_jump'));
});

test('What-If optimizer reflects July 2027 100% Sunday surcharge increase vs H1 2027 90%', () => {
  // Both February 2027 and August 2027 have 4 Sundays if we compare surcharge rate directly
  const simH1 = simulateMonthlyPattern({
    yearMonth: '2027-02',
    salaryMonth: SMMLV_2027,
    auxilioTransporteMonth: 0,
    scenario: createScenarioFromPattern('sunday_work_sun_rest'),
  });
  const simH2 = simulateMonthlyPattern({
    yearMonth: '2027-07',
    salaryMonth: SMMLV_2027,
    auxilioTransporteMonth: 0,
    scenario: createScenarioFromPattern('sunday_work_sun_rest'),
  });

  assert.equal(simH1.payroll.recargoDominicalPercent, 90);
  assert.equal(simH2.payroll.recargoDominicalPercent, 100);
  assert.ok(simH2.surchargesAndOvertime > simH1.surchargesAndOvertime);
});

test('buildScenarioDays projects current quincenal schedule to full month and preserves exact mensual schedule', () => {
  const quincenaDays = buildInitialDays('2026-08-01', {
    periodType: 'quincenal',
    skipSundaysAndHolidays: true,
    skipSaturdays: true,
    startHour: 8,
    endHour: 17,
    lunchHours: 1,
  });

  const projected = buildScenarioDays('2026-09', createScenarioFromPattern('current'), {
    days: quincenaDays,
    periodType: 'quincenal',
    startDate: '2026-08-01',
    skipRestDays: true,
    skipSaturdays: true,
    flexibleSchedule: false,
    mandatoryRestDayOfWeek: 0,
  });

  assert.equal(projected.projectedFromPeriod, true);
  assert.equal(projected.days.length, 30);
  assert.equal(projected.workWeekDays, 5);
  assert.ok(projected.days.filter((d) => d.worked).length >= 20);

  const exactMonthlyDays = buildInitialDays('2026-09-01', {
    periodType: 'mensual',
    skipSundaysAndHolidays: true,
    skipSaturdays: false,
    startHour: 7,
    endHour: 14,
    lunchHours: 0,
  });
  const exact = buildScenarioDays('2026-09', createScenarioFromPattern('current'), {
    days: exactMonthlyDays,
    periodType: 'mensual',
    startDate: '2026-09-01',
    skipRestDays: true,
    skipSaturdays: false,
    flexibleSchedule: false,
    mandatoryRestDayOfWeek: 0,
  });

  assert.equal(exact.projectedFromPeriod, false);
  assert.equal(exact.days.length, 30);
});

test('applyScenarioToPeriodDays and URL storage round-trip preserve mandatoryRestDayOfWeek', () => {
  const scenario = createScenarioFromPattern('sunday_work_weekday_rest');
  const applied = applyScenarioToPeriodDays('2026-09-01', 'mensual', scenario);

  assert.equal(applied.mandatoryRestDayOfWeek, 2);
  assert.equal(applied.days.length, 30);
  const tuesdays = applied.days.filter((d) => d.dayOfWeek === 2);
  const sundays = applied.days.filter((d) => d.dayOfWeek === 0);
  assert.ok(tuesdays.every((d) => d.worked === false && d.isMandatoryRestDay === true));
  assert.ok(sundays.every((d) => d.worked === true && d.isMandatoryRestDay === false));

  const query = serializeStateToParams({
    periodType: 'mensual',
    salaryMonth: String(SMMLV_2026),
    auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
    startDate: '2026-09-01',
    activePreset: applied.activePreset,
    skipRestDays: applied.skipRestDays,
    skipSaturdays: applied.skipSaturdays,
    flexibleSchedule: applied.flexibleSchedule,
    mandatoryRestDayOfWeek: applied.mandatoryRestDayOfWeek,
    compensatorio: '0',
    compensatorioMode: 'habitual',
    days: applied.days,
  });

  assert.ok(query.includes('rd=2'));
  const restored = deserializeStateFromParams(query);
  assert.equal(restored.mandatoryRestDayOfWeek, 2);
});

test('buildComparisonSummary formats team and annual figures clearly', () => {
  const simA = simulateMonthlyPattern({
    yearMonth: '2026-08',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('l_s_6x8_legacy'),
    headcount: 5,
  });
  const simB = simulateMonthlyPattern({
    yearMonth: '2026-08',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('l_s_6x7'),
    headcount: 5,
  });
  const cmp = compareMonthlyScenarios(simA, simB);
  const summary = buildComparisonSummary(simA, simB, cmp);

  assert.match(summary, /Comparativa de turnos ·/);
  assert.match(summary, /Equipo de 5 empleados/);
  assert.match(summary, /Ahorro con Escenario B/);
  assert.match(summary, /Proyección 12 meses/);
});
