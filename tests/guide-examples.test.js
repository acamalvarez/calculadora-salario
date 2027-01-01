import test from 'node:test';
import assert from 'node:assert/strict';
import { SURCHARGE_BADGE_META } from '../src/lib/guideContent.js';
import { GUIDED_EXAMPLES, buildGuidedExampleState } from '../src/lib/guideExamples.js';
import {
  MANUAL_HOUR_KEYS,
  calculateBenefitsAndEmployerCost,
  calculatePayroll,
  normalizeManualHours,
} from '../src/lib/payroll.js';
import { deserializeStateFromParams, serializeStateToParams } from '../src/lib/storage.js';

function evalState(state) {
  const payroll = calculatePayroll({
    salaryMonth: parseFloat(state.salaryMonth) || 0,
    auxilioTransporteMonth: parseFloat(state.auxilioTransporte) || 0,
    days: state.days,
    periodType: state.periodType,
    inputMode: state.inputMode,
    contractType: state.contractType,
    dailySalary: parseFloat(state.dailySalary) || 0,
    includeProportionalSundayRest: state.includeProportionalSundayRest,
    hasSubsidizedOrBeneficiaryHealth: state.hasSubsidizedOrBeneficiaryHealth,
    monthlyWorkedDaysOverride: state.monthlyWorkedDaysOverride,
    manualWorkedDays: state.manualWorkedDays,
    manualHours: normalizeManualHours(state.manualHours),
    startDate: state.startDate,
    compensatorio: parseFloat(state.compensatorio) || 0,
    compensatorioMode: state.compensatorioMode,
    workWeekDays: state.skipSaturdays ? 5 : 6,
    flexibleSchedule: state.skipSaturdays && state.flexibleSchedule,
    mandatoryRestDayOfWeek: state.mandatoryRestDayOfWeek,
    novedades: state.novedades,
  });
  const employer = calculateBenefitsAndEmployerCost(payroll, {
    arlRiskClass: 1,
    exonerated: true,
  });
  return { payroll, employer };
}

test('SURCHARGE_BADGE_META stays aligned with all MANUAL_HOUR_KEYS', () => {
  const metaKeys = SURCHARGE_BADGE_META.map((item) => item.key);
  assert.equal(metaKeys.length, MANUAL_HOUR_KEYS.length);
  assert.deepEqual(new Set(metaKeys), new Set(MANUAL_HOUR_KEYS));
  for (const item of SURCHARGE_BADGE_META) {
    assert.ok(item.short);
    assert.ok(item.title);
    assert.ok(item.when);
    assert.ok(item.cls);
  }
});

test('GUIDED_EXAMPLES metadata is complete and optimizer example resolves cleanly', () => {
  assert.equal(GUIDED_EXAMPLES.length, 5);
  const ids = new Set(GUIDED_EXAMPLES.map((item) => item.id));
  assert.equal(ids.size, 5);

  const optimizer = buildGuidedExampleState('optimizer_compare', new Date(2026, 7, 10));
  assert.ok(optimizer);
  assert.equal(optimizer.targetTab, 'optimizer');
  assert.equal(optimizer.patternA, 'l_s_6x8_legacy');
  assert.equal(optimizer.patternB, 'l_s_6x7');
});

test('calculator guided examples produce valid payroll and employer outputs in 2026 and 2027', () => {
  const referenceDates = [new Date(2026, 7, 10), new Date(2027, 1, 10)];

  for (const refDate of referenceDates) {
    const office = buildGuidedExampleState('office_quincenal', refDate);
    assert.ok(office?.state);
    const officeRes = evalState(office.state);
    assert.equal(officeRes.payroll.novedadesError, null);
    assert.equal(officeRes.payroll.compensatorioError, null);
    assert.ok(officeRes.payroll.salarioTotal > 0);
    assert.ok(officeRes.employer.costoTotalEmpresa > 0);

    const rotational = buildGuidedExampleState('rotational_mensual', refDate);
    assert.ok(rotational?.state);
    const rotRes = evalState(rotational.state);
    assert.equal(rotRes.payroll.novedadesError, null);
    assert.equal(rotRes.payroll.compensatorioError, null);
    assert.ok(rotRes.payroll.salarioTotal > 0);
    assert.ok(rotRes.payroll.pagoHoras > 0, 'rotational example should show surcharges');
    assert.ok(rotRes.employer.costoTotalEmpresa > 0);

    const totals = buildGuidedExampleState('totals_overtime', refDate);
    assert.ok(totals?.state);
    const totalsRes = evalState(totals.state);
    assert.equal(totalsRes.payroll.inputMode, 'totals');
    assert.equal(totalsRes.payroll.novedadesError, null);
    assert.equal(totalsRes.payroll.compensatorioError, null);
    assert.ok(totalsRes.payroll.salarioTotal > 0);
    assert.ok(totalsRes.payroll.pagoHoras > 0, 'totals example should compute surcharge pay');
    assert.ok(totalsRes.employer.costoTotalEmpresa > 0);

    const domestic = buildGuidedExampleState('domestic_part_time', refDate);
    assert.ok(domestic?.state);
    const domRes = evalState(domestic.state);
    assert.equal(domRes.payroll.contractType, 'por_dias');
    assert.equal(domRes.payroll.socialSecurityScheme, 'cotizante51');
    assert.equal(domRes.payroll.novedadesError, null);
    assert.equal(domRes.payroll.compensatorioError, null);
    assert.ok(domRes.payroll.salarioTotal > 0);
    assert.ok(domRes.payroll.pagoDescansoDominical > 0);
    assert.ok(domRes.employer.pilaMensual?.totalPila > 0);
    assert.ok(domRes.employer.costoTotalEmpresa > 0);
  }
});

test('all calculator guided examples round-trip through URL serialization accurately', () => {
  const refDate = new Date(2026, 7, 10);
  const calcExamples = GUIDED_EXAMPLES.filter((item) => item.targetTab === 'calculator');

  for (const example of calcExamples) {
    const built = buildGuidedExampleState(example.id, refDate);
    assert.ok(built?.state);
    const before = evalState(built.state);
    const params = serializeStateToParams(built.state);
    const restored = deserializeStateFromParams(params);
    assert.ok(restored, `failed to deserialize ${example.id}`);
    assert.equal(restored.periodType, built.state.periodType);
    assert.equal(restored.inputMode, built.state.inputMode);
    assert.equal(restored.contractType, built.state.contractType);
    const after = evalState(restored);
    assert.equal(after.payroll.salarioTotal, before.payroll.salarioTotal);
  }
});
