import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SMMLV_2026,
  AUXILIO_TRANSPORTE_2026,
  getColombianHolidays,
  getHolidayName,
  esDomingo,
  getHorasMensuales,
  getHorasOrdinariasDia,
  esHoraNocturna,
  getCostHours,
  listHours,
  classifyHour,
  getDiasQuincena,
  buildInitialDays,
  calculatePayroll,
  formatCOP,
  buildPlainTextSummary,
} from '../src/lib/payroll.js';

test('getColombianHolidays computes all 18 official holidays for 2021, 2026, and 2027', () => {
  const expected2021 = [
    '2021-01-01', '2021-01-11', '2021-03-22', '2021-04-01', '2021-04-02', '2021-05-01',
    '2021-05-17', '2021-06-07', '2021-06-14', '2021-07-05', '2021-07-20', '2021-08-07',
    '2021-08-16', '2021-10-18', '2021-11-01', '2021-11-15', '2021-12-08', '2021-12-25',
  ];
  assert.deepEqual(Array.from(getColombianHolidays(2021)).sort(), expected2021);

  const expected2026 = [
    '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01',
    '2026-05-18', '2026-06-08', '2026-06-15', '2026-06-29', '2026-07-20', '2026-08-07',
    '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16', '2026-12-08', '2026-12-25',
  ];
  assert.deepEqual(Array.from(getColombianHolidays(2026)).sort(), expected2026);

  const expected2027 = [
    '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01',
    '2027-05-10', '2027-05-31', '2027-06-07', '2027-07-05', '2027-07-20', '2027-08-07',
    '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08', '2027-12-25',
  ];
  assert.deepEqual(Array.from(getColombianHolidays(2027)).sort(), expected2027);
});

test('getHolidayName and esDomingo identify named holidays and Sundays', () => {
  assert.equal(getHolidayName(new Date(2026, 7, 7)), 'Batalla de Boyacá');
  assert.equal(getHolidayName(new Date(2026, 3, 3)), 'Viernes Santo');
  assert.equal(getHolidayName(new Date(2026, 7, 4)), null);

  assert.equal(esDomingo(new Date(2026, 7, 2)), true);
  assert.equal(esDomingo(new Date(2026, 7, 7)), true);
  assert.equal(esDomingo(new Date(2026, 7, 4)), false);
});

test('Ley 2101 de 2021 monthly hour divisor and ordinary daily hours transitions', () => {
  assert.equal(getHorasMensuales(new Date(2023, 6, 14)), 240);
  assert.equal(getHorasMensuales(new Date(2023, 6, 15)), 235);
  assert.equal(getHorasMensuales(new Date(2024, 6, 15)), 230);
  assert.equal(getHorasMensuales(new Date(2025, 6, 15)), 220);
  assert.equal(getHorasMensuales(new Date(2026, 6, 14)), 220);
  assert.equal(getHorasMensuales(new Date(2026, 6, 15)), 210);

  assert.equal(getHorasOrdinariasDia(new Date(2026, 6, 14)), 8);
  assert.equal(getHorasOrdinariasDia(new Date(2026, 6, 15)), 7);
});

test('Ley 2466 de 2025 night shift window and Sunday/holiday surcharge schedule', () => {
  assert.equal(esHoraNocturna(new Date(2025, 11, 24, 19)), false);
  assert.equal(esHoraNocturna(new Date(2025, 11, 24, 21)), true);
  assert.equal(esHoraNocturna(new Date(2025, 11, 25, 18)), false);
  assert.equal(esHoraNocturna(new Date(2025, 11, 25, 19)), true);
  assert.equal(esHoraNocturna(new Date(2026, 0, 10, 5)), true);
  assert.equal(esHoraNocturna(new Date(2026, 0, 10, 6)), false);

  assert.equal(getCostHours(new Date(2025, 5, 30)).dominical_diurna, 1.75);
  assert.equal(getCostHours(new Date(2025, 6, 1)).dominical_diurna, 1.8);
  assert.equal(getCostHours(new Date(2026, 6, 1)).dominical_diurna, 1.9);
  assert.equal(getCostHours(new Date(2026, 6, 1)).extra_dominical_nocturna, 2.65);
  assert.equal(getCostHours(new Date(2027, 6, 1)).dominical_diurna, 2.0);
  assert.equal(getCostHours(new Date(2027, 6, 1)).extra_dominical_nocturna, 2.75);
});

test('classifyHour classifies daytime, night, overtime, and midnight-crossing holiday shifts', () => {
  const tueShift = listHours(new Date(2026, 7, 4, 18), 9);
  const classifiedTue = classifyHour(tueShift);
  assert.equal(classifiedTue[0], 'ordinaria');
  assert.equal(classifiedTue[1], 'recargo_nocturno');
  assert.equal(classifiedTue[6], 'recargo_nocturno');
  assert.equal(classifiedTue[7], 'extra_nocturna');
  assert.equal(classifiedTue[8], 'extra_nocturna');

  const satToSun = listHours(new Date(2026, 7, 1, 20), 8);
  const classifiedSat = classifyHour(satToSun);
  assert.equal(classifiedSat[0], 'recargo_nocturno');
  assert.equal(classifiedSat[3], 'recargo_nocturno');
  assert.equal(classifiedSat[4], 'dominical_nocturna');
  assert.equal(classifiedSat[6], 'dominical_nocturna');
  assert.equal(classifiedSat[7], 'extra_dominical_nocturna');
});

test('getDiasQuincena enforces 30-day commercial payroll month', () => {
  assert.equal(getDiasQuincena(new Date(2026, 0, 1)), 15);
  assert.equal(getDiasQuincena(new Date(2026, 0, 16)), 15);
  assert.equal(getDiasQuincena(new Date(2026, 1, 16)), 15);
  assert.equal(getDiasQuincena(new Date(2026, 1, 20)), 11);
  assert.equal(getDiasQuincena(new Date(2026, 0, 31)), 1);
  assert.equal(getDiasQuincena(new Date(2026, 2, 10)), 6);
});

test('calculatePayroll computes exact base quincena, deductions, and plain-text summary', () => {
  const days = buildInitialDays('2026-02-16', { skipSundaysAndHolidays: true, startHour: 6 });
  assert.equal(days.length, 13);

  const result = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    compensatorio: 0,
  });

  assert.equal(result.diasQuincena, 15);
  assert.equal(result.totalHorasDominicales, 0);
  const expectedNet = (SMMLV_2026 / 2) * 0.92 + AUXILIO_TRANSPORTE_2026 / 2;
  assert.equal(Math.round(result.salarioTotal), Math.round(expectedNet));
  assert.equal(result.compensatorioError, null);
  assert.equal(result.exceedsTwoSmmlv, false);

  const summary = buildPlainTextSummary(result, days[0].date, days[days.length - 1].date);
  assert.ok(summary.includes(formatCOP(expectedNet)));
  assert.ok(summary.includes('Salud (4%)'));
  assert.ok(summary.includes('Pensión (4%)'));
});

test('calculatePayroll validates compensatorio bounds and 2 SMMLV warning', () => {
  const days = buildInitialDays('2026-08-01', { skipSundaysAndHolidays: false, startHour: 6, numHours: 7 });

  const invalidHigh = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    compensatorio: 999,
  });
  assert.ok(invalidHigh.compensatorioError);

  const invalidNeg = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    compensatorio: -1,
  });
  assert.ok(invalidNeg.compensatorioError);

  const validComp = calculatePayroll({
    salaryMonth: 4000000,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    compensatorio: 7,
  });
  assert.equal(validComp.compensatorioError, null);
  assert.equal(validComp.compensatorio, 7);
  assert.equal(validComp.exceedsTwoSmmlv, true);
  assert.equal(validComp.horasMensuales, 210);
  assert.equal(validComp.recargoDominicalPercent, 90);
  assert.equal(validComp.nightStartHour, 19);
});
