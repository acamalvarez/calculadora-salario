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
  listWorkedSlots,
  classifySlots,
  getDiasQuincena,
  buildInitialDays,
  calculatePayroll,
  formatCOP,
  formatHalfHour,
  formatHours,
  getElapsedHours,
  crossesMidnight,
  getNetWorkedHours,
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

test('30-minute time helpers format and compute elapsed, midnight, and net hours', () => {
  assert.equal(formatHalfHour(8), '08:00');
  assert.equal(formatHalfHour(8.5), '08:30');
  assert.equal(formatHalfHour(0), '00:00');
  assert.equal(formatHalfHour(23.5), '23:30');

  assert.equal(formatHours(8), '8');
  assert.equal(formatHours(8.5), '8.5');
  assert.equal(formatHours(0.5), '0.5');

  assert.equal(getElapsedHours(8, 17), 9);
  assert.equal(getElapsedHours(8.5, 17), 8.5);
  assert.equal(getElapsedHours(22, 5.5), 7.5);
  assert.equal(getElapsedHours(8, 8), 0);

  assert.equal(crossesMidnight(8, 17), false);
  assert.equal(crossesMidnight(22, 6), true);
  assert.equal(crossesMidnight(8, 8), false);

  assert.equal(getNetWorkedHours({ worked: true, startHour: 8, endHour: 17, lunchHours: 1 }), 8);
  assert.equal(getNetWorkedHours({ worked: true, startHour: 7.5, endHour: 17, lunchHours: 0.5 }), 9);
  assert.equal(getNetWorkedHours({ worked: false, startHour: 8, endHour: 17, lunchHours: 1 }), 0);
  assert.equal(getNetWorkedHours({ worked: true, startHour: 8, endHour: 9, lunchHours: 2 }), 0);
});

test('Oficina L–V preset (08:00–17:00, 1 h lunch) skips Saturdays and avoids phantom overtime post-July 2026', () => {
  const days = buildInitialDays('2026-08-01', {
    skipSundaysAndHolidays: true,
    skipSaturdays: true,
    startHour: 8,
    endHour: 17,
    lunchHours: 1,
  });

  // Aug 1–15, 2026: 15 days -> Sat Aug 1, Sun Aug 2, Fri Aug 7 (Batalla de Boyacá), Sat Aug 8, Sun Aug 9, Sat Aug 15 rested -> 9 worked weekdays
  const workedDays = days.filter((d) => d.worked);
  assert.equal(workedDays.length, 9);
  assert.equal(days.filter((d) => d.isSaturday).every((d) => !d.worked), true);

  const result = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    workWeekDays: 5,
  });

  assert.equal(result.ordinaryHoursPerDay, 8);
  assert.equal(result.workWeekDays, 5);
  assert.equal(result.sumTotalTipoHora.ordinaria, 72);
  assert.equal(result.sumTotalTipoHora.extra_diurna, 0);
  assert.equal(result.pagoHoras, 0);
});

test('lunch break shifts clock span accurately across 19:00 night boundary and 30-min steps', () => {
  // 08:00–20:00 with 1 h lunch on L–V -> 11 h worked: 8 h ordinaria, 2 h extra_diurna (17–19), 1 h extra_nocturna (19–20)
  const overtimeRes = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 5,
    days: [{ date: '2026-08-04', worked: true, startHour: 8, endHour: 20, lunchHours: 1 }],
  });
  assert.equal(overtimeRes.sumTotalTipoHora.ordinaria, 8);
  assert.equal(overtimeRes.sumTotalTipoHora.extra_diurna, 2);
  assert.equal(overtimeRes.sumTotalTipoHora.extra_nocturna, 1);

  // 11:00–20:00 with 1 h lunch on L–V -> 8 h worked: 7 h ordinaria + 1 h recargo_nocturno (19–20)
  const midDayRes = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 5,
    days: [{ date: '2026-08-04', worked: true, startHour: 11, endHour: 20, lunchHours: 1 }],
  });
  assert.equal(midDayRes.sumTotalTipoHora.ordinaria, 7);
  assert.equal(midDayRes.sumTotalTipoHora.recargo_nocturno, 1);

  // 30-min steps: 11:30–19:30 with 0 h lunch on L–V -> 7.5 h ordinaria + 0.5 h recargo_nocturno
  const halfHourRes = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 5,
    days: [{ date: '2026-08-04', worked: true, startHour: 11.5, endHour: 19.5, lunchHours: 0 }],
  });
  assert.equal(halfHourRes.sumTotalTipoHora.ordinaria, 7.5);
  assert.equal(halfHourRes.sumTotalTipoHora.recargo_nocturno, 0.5);
  // Hour rate = 2,100,000 / 210 = 10,000 -> 0.5 h * 10,000 * 0.35 = 1,750
  assert.equal(Math.round(halfHourRes.pagoPorTipoHora.recargo_nocturno), 1750);

  const summary = buildPlainTextSummary(halfHourRes, '2026-08-04', '2026-08-04');
  assert.ok(summary.includes('Recargo nocturno (0.5 h)'));
});

test('overnight 30-min shift crossing Saturday into Sunday classifies slots and supports half-hour compensatorio', () => {
  // Saturday 2026-08-01 22:00 -> Sunday 2026-08-02 05:30 (7.5 h, L–S -> 7 h ordinary)
  // 22:00–00:00 = 2 h recargo_nocturno
  // 00:00–05:00 = 5 h dominical_nocturna
  // 05:00–05:30 = 0.5 h extra_dominical_nocturna
  const slots = listWorkedSlots(new Date(2026, 7, 1), 22, 7.5, 0);
  assert.equal(slots.length, 15);
  const types = classifySlots(slots, { workWeekDays: 6 });
  assert.equal(types.filter((t) => t === 'recargo_nocturno').length, 4);
  assert.equal(types.filter((t) => t === 'dominical_nocturna').length, 10);
  assert.equal(types.filter((t) => t === 'extra_dominical_nocturna').length, 1);

  const res = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 6,
    compensatorio: 2.5,
    days: [{ date: '2026-08-01', worked: true, startHour: 22, endHour: 5.5, lunchHours: 0 }],
  });
  assert.equal(res.sumTotalTipoHora.recargo_nocturno, 2);
  assert.equal(res.sumTotalTipoHora.dominical_nocturna, 5);
  assert.equal(res.sumTotalTipoHora.extra_dominical_nocturna, 0.5);
  assert.equal(res.totalHorasDominicales, 5);
  assert.equal(res.compensatorio, 2.5);
  assert.equal(res.compensatorioError, null);
  assert.equal(Math.round(res.valorHorasCompensatorio), 25000);
});
