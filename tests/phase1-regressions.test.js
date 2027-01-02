import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SMMLV_2026,
  AUXILIO_TRANSPORTE_2026,
  SMMLV_2027,
  AUXILIO_TRANSPORTE_2027,
  applyPartTimeDaysPerWeek,
  buildDaysForPreset,
  buildInitialDays,
  buildPlainTextSummary,
  calculateBenefitsAndEmployerCost,
  calculatePayroll,
  clearAllDays,
  formatCOP,
  getNetWorkedHours,
} from '../src/lib/payroll.js';
import {
  deserializeStateFromParams,
  reconcileStoredStateForDate,
  serializeStateToParams,
} from '../src/lib/storage.js';
import {
  applyScenarioToPeriodDays,
  createScenarioFromPattern,
  simulateMonthlyPattern,
} from '../src/lib/optimizer.js';

test('Ley 2101 transitional 44h weekly cap (pre-July 2026) generates 4h overtime on 6x8 while default preset stays at 44h', () => {
  // Week of Mon 2026-06-01 to Sun 2026-06-07 (no holidays in this week; 44 h/week statutory cap)
  const presetDays = buildDaysForPreset('2026-06-01', 'morning', {
    periodType: 'semanal',
    skipRestDays: true,
    skipSaturdays: false,
  });

  const presetRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days: presetDays,
    periodType: 'semanal',
    workWeekDays: 6,
  });
  assert.equal(presetRes.horasSemanales, 44);
  assert.equal(presetRes.sumTotalTipoHora.ordinaria, 44);
  assert.equal(presetRes.sumTotalTipoHora.extra_diurna, 0);

  // Explicit 6x8 = 48h schedule in June 2026 must convert the last 4h on Saturday into weekly overtime
  const explicit6x8 = buildInitialDays('2026-06-01', {
    periodType: 'semanal',
    skipSundaysAndHolidays: true,
    skipSaturdays: false,
    startHour: 7,
    endHour: 15,
    lunchHours: 0,
  });
  const res6x8 = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days: explicit6x8,
    periodType: 'semanal',
    workWeekDays: 6,
  });
  assert.equal(res6x8.sumTotalTipoHora.ordinaria, 44);
  assert.equal(res6x8.sumTotalTipoHora.extra_diurna, 4);
});

test('FSP 4 SMMLV boundary holds under IEEE-754 proration with unpaid absences', () => {
  const days = buildDaysForPreset('2027-01-16', 'morning', {
    periodType: 'quincenal',
    skipRestDays: true,
    skipSaturdays: false,
  });
  const res = calculatePayroll({
    salaryMonth: 4 * SMMLV_2027,
    auxilioTransporteMonth: 0,
    days,
    periodType: 'quincenal',
    novedades: { ausenciaNoRemunerada: 3 },
  });

  assert.equal(res.diasCotizados, 12);
  assert.equal(res.fspRate, 0.01);
  assert.ok(res.fsp > 0);
});

test('Full-time proportional 1 SMMLV IBC floor activates when disability or below-SMMLV pay drops baseSalarial', () => {
  const days = buildDaysForPreset('2027-02-01', 'morning', {
    periodType: 'quincenal',
    skipRestDays: true,
    skipSaturdays: false,
  });

  // Below-SMMLV base salary in full-time mode -> IBC floored to 15/30 of SMMLV_2027
  const res = calculatePayroll({
    salaryMonth: 1_200_000,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    days,
    periodType: 'quincenal',
  });

  const expectedMinIbc = (SMMLV_2027 / 30) * 15;
  assert.equal(res.ibcFloored, true);
  assert.equal(Math.round(res.ibc), Math.round(expectedMinIbc));
  assert.equal(Math.round(res.salud), Math.round(expectedMinIbc * 0.04));
  assert.equal(Math.round(res.pension), Math.round(expectedMinIbc * 0.04));

  const text = buildPlainTextSummary(res, '2027-02-01', '2027-02-15');
  assert.ok(text.includes('IBC piso 1 SMMLV'));
});

test('Auxilio de transporte automatically drops to $0 above 2 SMMLV unless forceExtralegalAuxilio is enabled', () => {
  const salaryAboveCap = 2 * SMMLV_2027 + 150_000;
  const days = buildDaysForPreset('2027-03-01', 'morning', {
    periodType: 'mensual',
    skipRestDays: true,
    skipSaturdays: true,
  });

  const dropped = calculatePayroll({
    salaryMonth: salaryAboveCap,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    days,
    periodType: 'mensual',
    workWeekDays: 5,
  });
  assert.equal(dropped.exceedsTwoSmmlv, true);
  assert.equal(dropped.auxilioAutoDropped, true);
  assert.equal(dropped.forceExtralegalAuxilio, false);
  assert.equal(dropped.pagoDiasTransporte, 0);
  assert.equal(Math.round(dropped.totalDevengado), salaryAboveCap);

  const forced = calculatePayroll({
    salaryMonth: salaryAboveCap,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    forceExtralegalAuxilio: true,
    days,
    periodType: 'mensual',
    workWeekDays: 5,
  });
  assert.equal(forced.exceedsTwoSmmlv, true);
  assert.equal(forced.auxilioAutoDropped, false);
  assert.equal(forced.forceExtralegalAuxilio, true);
  assert.equal(Math.round(forced.pagoDiasTransporte), AUXILIO_TRANSPORTE_2027);
  assert.equal(Math.round(forced.totalDevengado), salaryAboveCap + AUXILIO_TRANSPORTE_2027);

  // Optimizer simulation respects auto-drop and extralegal override identically
  const simDropped = simulateMonthlyPattern({
    yearMonth: '2027-03',
    salaryMonth: salaryAboveCap,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    scenario: 'l_v_5x8',
  });
  const simForced = simulateMonthlyPattern({
    yearMonth: '2027-03',
    salaryMonth: salaryAboveCap,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    forceExtralegalAuxilio: true,
    scenario: 'l_v_5x8',
  });
  assert.equal(simDropped.payroll.pagoDiasTransporte, 0);
  assert.equal(Math.round(simForced.payroll.pagoDiasTransporte), AUXILIO_TRANSPORTE_2027);
});

test('Employer cost excludes disability/vacation from ARL & parafiscales, preserves prestaciones, and deducts EPS/ARL reimbursements', () => {
  const salary = 2 * SMMLV_2026; // 3,501,810 -> 66.67% EPS disability is above 1 SMMLV daily floor
  const days = clearAllDays(
    buildDaysForPreset('2026-09-01', null, { periodType: 'quincenal' })
  );

  // 5 days EPS disability + 10 ordinary days in a 15-day quincena
  const payrollEps = calculatePayroll({
    salaryMonth: salary,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    periodType: 'quincenal',
    novedades: { incapacidadEps: 5 },
  });
  const costEps = calculateBenefitsAndEmployerCost(payrollEps, {
    arlRiskClass: 1,
    exonerated: false,
  });

  // PILA multi-line active IBC: 10 active days at 100% salaryDay (excluding the 5 EPS disability days at 66.67%)
  const expectedActiveIbc = (salary / 30) * 10;
  assert.equal(Math.round(costEps.arlIbc), Math.round(expectedActiveIbc));
  assert.equal(Math.round(costEps.parafiscalesIbc), Math.round(expectedActiveIbc));
  assert.equal(
    Math.round(costEps.aportesEmpleador.caja),
    Math.round(costEps.parafiscalesIbc * 0.04)
  );
  assert.equal(
    Math.round(costEps.aportesEmpleador.sena),
    Math.round(costEps.parafiscalesIbc * 0.02)
  );
  assert.equal(
    Math.round(costEps.aportesEmpleador.icbf),
    Math.round(costEps.parafiscalesIbc * 0.03)
  );

  // Prestaciones accrue on full ordinary salary (15 * salaryDay + 10 days transport), not reduced 66.67%
  const fullSalaryQuincena = (salary / 30) * 15;
  const expectedBasePrestaciones = fullSalaryQuincena + payrollEps.pagoDiasTransporte;
  assert.equal(Math.round(costEps.prestaciones.prima), Math.round(expectedBasePrestaciones / 12));
  assert.equal(Math.round(costEps.prestaciones.vacaciones), Math.round(fullSalaryQuincena / 24));

  // Decreto 2943/2013: employer assumes days 1-2; EPS reimburses days 3-5 (3/5 of pagoIncapEps)
  const expectedReimbursementEps = (payrollEps.pagoIncapEps / 5) * 3;
  assert.equal(Math.round(costEps.reembolsoIncapacidades), Math.round(expectedReimbursementEps));
  assert.equal(
    Math.round(costEps.costoTotalEmpresa),
    Math.round(
      payrollEps.totalDevengado -
        expectedReimbursementEps +
        costEps.aportesEmpleador.total +
        costEps.prestaciones.total
    )
  );

  // 4 days ARL disability + 3 days vacation -> ARL excludes all 7 days; parafiscales exclude only the 4 ARL disability days
  const payrollArlVac = calculatePayroll({
    salaryMonth: salary,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    periodType: 'quincenal',
    novedades: { incapacidadArl: 4, vacaciones: 3 },
  });
  const costArlVac = calculateBenefitsAndEmployerCost(payrollArlVac, {
    arlRiskClass: 3,
    exonerated: true,
  });
  assert.equal(Math.round(costArlVac.arlIbc), Math.round(payrollArlVac.ibc * (8 / 15)));
  assert.equal(Math.round(costArlVac.parafiscalesIbc), Math.round(payrollArlVac.ibc * (11 / 15)));
  assert.equal(Math.round(costArlVac.reembolsoIncapacidades), Math.round(payrollArlVac.pagoIncapArl));
});

test('Optimizer rotational_2x2x2 and applyScenarioToPeriodDays compute habitual compensatory rest without error', () => {
  const simRot = simulateMonthlyPattern({
    yearMonth: '2026-09',
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    scenario: createScenarioFromPattern('rotational_2x2x2'),
  });

  assert.equal(simRot.payroll.compensatorioError, null);
  assert.ok(simRot.payroll.compensatorio > 0);
  assert.equal(simRot.payroll.compensatorioMode, 'habitual');
  assert.equal(
    Math.round(simRot.basicAndTransport + simRot.surchargesAndOvertime),
    Math.round(simRot.employeeGrossPay)
  );

  const applied = applyScenarioToPeriodDays('2026-09-01', 'mensual', 'sunday_work_sun_rest');
  assert.equal(applied.compensatorio, 28);
  assert.equal(applied.compensatorioMode, 'habitual');
});

test('Part-time holiday substitution, weekly totals Sunday rest cap, and Jan 1 custom schedule rollover work accurately', () => {
  // August 2026 has Fri Aug 7 and Mon Aug 17 holidays -> 3 days/week [Mon, Wed, Fri] substitutes both within their ISO weeks
  const augBase = buildDaysForPreset('2026-08-01', null, { periodType: 'mensual' });
  const aug3x = applyPartTimeDaysPerWeek(augBase, 3);
  const workedDates = aug3x.filter((d) => d.worked).map((d) => d.date);
  assert.equal(workedDates.length, 13);
  assert.equal(workedDates.includes('2026-08-07'), false);
  assert.equal(workedDates.includes('2026-08-17'), false);

  // Totals mode weekly 7 worked days caps proportional Sunday rest at 6/6 (1.0x dailySalary, never 7/6)
  const dailySalary = 70_000;
  const weeklyTotals7 = calculatePayroll({
    salaryMonth: SMMLV_2027,
    auxilioTransporteMonth: 0,
    periodType: 'semanal',
    inputMode: 'totals',
    contractType: 'por_dias',
    dailySalary,
    manualWorkedDays: 7,
    startDate: '2027-02-01',
    includeProportionalSundayRest: true,
  });
  assert.equal(weeklyTotals7.workedDaysInPeriod, 7);
  assert.equal(weeklyTotals7.ordinaryWorkedDaysInPeriod, 6);
  assert.equal(Math.round(weeklyTotals7.pagoDescansoDominical), dailySalary);

  // Custom weekend-only por_dias schedule (partTimeDaysPerWeek: null) survives Jan 1 rollover
  const decBase = clearAllDays(
    buildDaysForPreset('2026-12-01', null, { periodType: 'mensual', skipRestDays: false })
  );
  const customWeekendDays = decBase.map((d) => {
    if (d.dayOfWeek === 6 || d.dayOfWeek === 0) {
      const updated = { ...d, worked: true, startHour: 9, endHour: 16, lunchHours: 1 };
      return { ...updated, numHours: getNetWorkedHours(updated) };
    }
    return d;
  });

  const { state: rolled, rolledOverFromYear } = reconcileStoredStateForDate(
    {
      periodType: 'mensual',
      contractType: 'por_dias',
      partTimeDaysPerWeek: null,
      dailySalary: '80000',
      salaryMonth: String(SMMLV_2026),
      auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
      startDate: '2026-12-01',
      skipRestDays: false,
      skipSaturdays: false,
      days: customWeekendDays,
      savedAt: '2026-12-20',
    },
    new Date(2027, 0, 2)
  );

  assert.equal(rolledOverFromYear, 2026);
  assert.equal(rolled.partTimeDaysPerWeek, null);
  const rolledWorked = rolled.days.filter((d) => d.worked && getNetWorkedHours(d) > 0);
  assert.ok(rolledWorked.length >= 8);
  assert.ok(rolledWorked.every((d) => d.dayOfWeek === 6 || d.dayOfWeek === 0));
  assert.ok(rolledWorked.every((d) => d.startHour === 9 && d.endHour === 16 && d.lunchHours === 1));
});

test('Share URL round-trips ARL class, exoneration, and extralegal auxilio; plain-text PILA & mid-period night rule work', () => {
  const days = buildDaysForPreset('2027-02-01', 'morning', { periodType: 'quincenal' });

  // Default values omit arl, ex, xa
  const defaultQuery = serializeStateToParams({
    periodType: 'quincenal',
    salaryMonth: String(SMMLV_2027),
    auxilioTransporte: String(AUXILIO_TRANSPORTE_2027),
    forceExtralegalAuxilio: false,
    arlRiskClass: 1,
    exonerated: true,
    startDate: '2027-02-01',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    days,
  });
  assert.equal(defaultQuery.includes('arl='), false);
  assert.equal(defaultQuery.includes('ex='), false);
  assert.equal(defaultQuery.includes('xa='), false);

  // Non-default employer & extralegal settings round-trip cleanly
  const customQuery = serializeStateToParams({
    periodType: 'quincenal',
    salaryMonth: String(3 * SMMLV_2027),
    auxilioTransporte: '200000',
    forceExtralegalAuxilio: true,
    arlRiskClass: 4,
    exonerated: false,
    startDate: '2027-02-01',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    days,
  });
  const restored = deserializeStateFromParams(`?${customQuery}`);
  assert.equal(restored.arlRiskClass, 4);
  assert.equal(restored.exonerated, false);
  assert.equal(restored.forceExtralegalAuxilio, true);

  // Non-exonerated por_dias contributivo plain-text PILA breakdown includes Salud, SENA, and ICBF
  const ptRes = calculatePayroll({
    salaryMonth: SMMLV_2027,
    auxilioTransporteMonth: 0,
    periodType: 'semanal',
    inputMode: 'totals',
    contractType: 'por_dias',
    dailySalary: 80_000,
    manualWorkedDays: 2,
    hasSubsidizedOrBeneficiaryHealth: false,
    startDate: '2027-02-01',
  });
  const ptCost = calculateBenefitsAndEmployerCost(ptRes, { arlRiskClass: 2, exonerated: false });
  const summary = buildPlainTextSummary(ptRes, '2027-02-01', '2027-02-07', ptCost);
  assert.ok(summary.includes(`Salud ${formatCOP(ptCost.pilaMensual.empleador.salud)}`));
  assert.ok(summary.includes(`SENA ${formatCOP(ptCost.pilaMensual.empleador.sena)}`));
  assert.ok(summary.includes(`ICBF ${formatCOP(ptCost.pilaMensual.empleador.icbf)}`));

  // Mid-period Ley 2466 nightStartHour change (Dec 16 - Dec 31, 2025 crosses Dec 25, 2025)
  const dec2025Totals = calculatePayroll({
    salaryMonth: 1_423_500,
    auxilioTransporteMonth: 200_000,
    periodType: 'quincenal',
    inputMode: 'totals',
    startDate: '2025-12-16',
    manualHours: { recargo_nocturno: 4 },
  });
  assert.equal(dec2025Totals.hasMidPeriodRuleChange, true);
});
