import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SMMLV_2026,
  AUXILIO_TRANSPORTE_2026,
  SMMLV_2027,
  AUXILIO_TRANSPORTE_2027,
  getLegalValuesForDate,
  getColombianHolidays,
  getHolidayName,
  esDomingo,
  getHorasSemanales,
  getHorasMensuales,
  getHorasOrdinariasDia,
  esHoraNocturna,
  getCostHours,
  getFspRate,
  listHours,
  classifyHour,
  listWorkedSlots,
  classifySlots,
  getDiasQuincena,
  getAdjacentQuincenaDate,
  buildInitialDays,
  applyRotational2x2x2,
  calculatePayroll,
  formatCOP,
  formatCOPInput,
  parseCOPInput,
  formatHalfHour,
  formatHours,
  getElapsedHours,
  crossesMidnight,
  getNetWorkedHours,
  buildPlainTextSummary,
} from '../src/lib/payroll.js';
import {
  buildDaysForPreset,
  serializeStateToParams,
  deserializeStateFromParams,
} from '../src/lib/storage.js';

test('getColombianHolidays computes 18 holidays through 2025 and 19 holidays from 2026 (Ley 2578 de 2026)', () => {
  const expected2021 = [
    '2021-01-01', '2021-01-11', '2021-03-22', '2021-04-01', '2021-04-02', '2021-05-01',
    '2021-05-17', '2021-06-07', '2021-06-14', '2021-07-05', '2021-07-20', '2021-08-07',
    '2021-08-16', '2021-10-18', '2021-11-01', '2021-11-15', '2021-12-08', '2021-12-25',
  ];
  assert.deepEqual(Array.from(getColombianHolidays(2021)).sort(), expected2021);

  const expected2026 = [
    '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01',
    '2026-05-18', '2026-06-08', '2026-06-15', '2026-06-29', '2026-07-13', '2026-07-20',
    '2026-08-07', '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16', '2026-12-08',
    '2026-12-25',
  ];
  assert.deepEqual(Array.from(getColombianHolidays(2026)).sort(), expected2026);
  assert.equal(getHolidayName(new Date(2026, 6, 13)), 'Virgen de Chiquinquirá');

  const expected2027 = [
    '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01',
    '2027-05-10', '2027-05-31', '2027-06-07', '2027-07-05', '2027-07-12', '2027-07-20',
    '2027-08-07', '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08',
    '2027-12-25',
  ];
  assert.deepEqual(Array.from(getColombianHolidays(2027)).sort(), expected2027);
  assert.equal(getHolidayName(new Date(2027, 6, 12)), 'Virgen de Chiquinquirá');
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

test('getLegalValuesForDate resolves 2023–2027 SMMLV and auxilio de transporte dynamically', () => {
  assert.deepEqual(getLegalValuesForDate(new Date(2026, 5, 1)), {
    year: 2026,
    smmlv: SMMLV_2026,
    auxilioTransporte: AUXILIO_TRANSPORTE_2026,
  });
  assert.deepEqual(getLegalValuesForDate(new Date(2027, 0, 1)), {
    year: 2027,
    smmlv: SMMLV_2027,
    auxilioTransporte: AUXILIO_TRANSPORTE_2027,
  });
  // Clamping for out-of-range years
  assert.equal(getLegalValuesForDate(new Date(2020, 0, 1)).year, 2023);
  assert.equal(getLegalValuesForDate(new Date(2030, 0, 1)).year, 2027);

  // 2 SMMLV threshold uses 2027 SMMLV in 2027 (3,600,000 <= 2 * 1,927,746 = 3,855,492)
  const days2027 = buildInitialDays('2027-01-01', { skipSundaysAndHolidays: true, startHour: 6 });
  const res2027 = calculatePayroll({
    salaryMonth: 3600000,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    days: days2027,
  });
  assert.equal(res2027.legalValuesYear, 2027);
  assert.equal(res2027.exceedsTwoSmmlv, false);
});

test('working an extra Saturday in L–V schedule pays overtime instead of $0', () => {
  // Saturday 2026-08-01 worked 08:00–14:00 (6 h) under L–V (5-day) schedule
  const res = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 5,
    days: [{ date: '2026-08-01', worked: true, startHour: 8, endHour: 14, lunchHours: 0 }],
  });
  assert.equal(res.sumTotalTipoHora.ordinaria, 0);
  assert.equal(res.sumTotalTipoHora.extra_diurna, 6);
  // 6 h * 10,000 * 1.25 = 75,000
  assert.equal(Math.round(res.pagoPorTipoHora.extra_diurna), 75000);
  assert.equal(res.hasOvertimeCapWarning, true);
  assert.equal(res.overtimeDailyExceeded.length, 1);
});

test('flexible L–V schedule allows up to 9 h/day within 42 h/week and converts excess to overtime', () => {
  assert.equal(getHorasSemanales(new Date(2026, 7, 3)), 42);
  assert.equal(getHorasOrdinariasDia(new Date(2026, 7, 3), 5, true), 9);

  // Mon–Thu 8.5 h + Fri 8 h = 42 h -> 0 overtime
  const week42 = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 5,
    flexibleSchedule: true,
    days: [
      { date: '2026-08-03', worked: true, startHour: 8, endHour: 17.5, lunchHours: 1 }, // 8.5 h
      { date: '2026-08-04', worked: true, startHour: 8, endHour: 17.5, lunchHours: 1 }, // 8.5 h
      { date: '2026-08-05', worked: true, startHour: 8, endHour: 17.5, lunchHours: 1 }, // 8.5 h
      { date: '2026-08-06', worked: true, startHour: 8, endHour: 17.5, lunchHours: 1 }, // 8.5 h
      { date: '2026-08-10', worked: false, startHour: 8, endHour: 17, lunchHours: 1 },
    ],
  });
  assert.equal(week42.sumTotalTipoHora.ordinaria, 34);
  assert.equal(week42.sumTotalTipoHora.extra_diurna, 0);

  // Mon–Fri 9 h each = 45 h -> 42 h ordinary + 3 h extra_diurna on Friday (exceeds 2 h/day cap)
  const week45 = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 5,
    flexibleSchedule: true,
    days: [
      { date: '2026-08-10', worked: true, startHour: 8, endHour: 18, lunchHours: 1 }, // Mon 9 h
      { date: '2026-08-11', worked: true, startHour: 8, endHour: 18, lunchHours: 1 }, // Tue 9 h
      { date: '2026-08-12', worked: true, startHour: 8, endHour: 18, lunchHours: 1 }, // Wed 9 h
      { date: '2026-08-13', worked: true, startHour: 8, endHour: 18, lunchHours: 1 }, // Thu 9 h
      { date: '2026-08-14', worked: true, startHour: 8, endHour: 18, lunchHours: 1 }, // Fri 9 h -> 6 ord + 3 extra
    ],
  });
  assert.equal(week45.sumTotalTipoHora.ordinaria, 42);
  assert.equal(week45.sumTotalTipoHora.extra_diurna, 3);
  assert.equal(week45.overtimeDailyExceeded.length, 1);
  assert.equal(week45.overtimeDailyExceeded[0].date, '2026-08-14');
});

test('FSP progressive brackets and 25 SMMLV IBC cap apply accurately', () => {
  assert.equal(getFspRate(3.9 * SMMLV_2026, SMMLV_2026), 0);
  assert.equal(getFspRate(4 * SMMLV_2026, SMMLV_2026), 0.01);
  assert.equal(getFspRate(16 * SMMLV_2026, SMMLV_2026), 0.012);
  assert.equal(getFspRate(17 * SMMLV_2026, SMMLV_2026), 0.014);
  assert.equal(getFspRate(18 * SMMLV_2026, SMMLV_2026), 0.016);
  assert.equal(getFspRate(19 * SMMLV_2026, SMMLV_2026), 0.018);
  assert.equal(getFspRate(20 * SMMLV_2026, SMMLV_2026), 0.02);

  const days = buildInitialDays('2026-08-01', { skipSundaysAndHolidays: true, startHour: 6 });

  // 5 SMMLV -> 1% FSP on quincena IBC
  const midSalary = 5 * SMMLV_2026;
  const resMid = calculatePayroll({
    salaryMonth: midSalary,
    auxilioTransporteMonth: 0,
    days,
  });
  assert.equal(resMid.ibcCapped, false);
  assert.equal(resMid.fspRate, 0.01);
  assert.equal(Math.round(resMid.fsp), Math.round((midSalary / 2) * 0.01));

  // 30 SMMLV -> IBC capped at 25 SMMLV / 2, FSP at 2%
  const highSalary = 30 * SMMLV_2026;
  const resHigh = calculatePayroll({
    salaryMonth: highSalary,
    auxilioTransporteMonth: 0,
    days,
  });
  const expectedMaxIbc = (25 * SMMLV_2026) / 2;
  assert.equal(resHigh.ibcCapped, true);
  assert.equal(Math.round(resHigh.ibc), Math.round(expectedMaxIbc));
  assert.equal(resHigh.fspRate, 0.02);
  assert.equal(Math.round(resHigh.salud), Math.round(expectedMaxIbc * 0.04));
  assert.equal(Math.round(resHigh.fsp), Math.round(expectedMaxIbc * 0.02));

  const summary = buildPlainTextSummary(resHigh, days[0].date, days[days.length - 1].date);
  assert.ok(summary.includes('IBC tope 25 SMMLV'));
  assert.ok(summary.includes('Fondo de Solidaridad Pensional (2%)'));
});

test('compensatorio distinguishes Art. 181 habitual vs Art. 180 ocasional modes', () => {
  // Sunday 2026-08-02 08:00–15:00 (7 h dominical_diurna, recargo 90%, hourRate = 10,000)
  // pagoHoras = 7 * 10,000 * 1.90 = 133,000
  const baseInput = {
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    workWeekDays: 6,
    compensatorio: 7,
    days: [{ date: '2026-08-02', worked: true, startHour: 8, endHour: 15, lunchHours: 0 }],
  };

  // Habitual (Art. 181): subtracts 1.0x (70,000), leaving 0.90x surcharge (63,000)
  const habitual = calculatePayroll({ ...baseInput, compensatorioMode: 'habitual' });
  assert.equal(Math.round(habitual.valorHorasCompensatorio), 70000);
  assert.equal(Math.round(habitual.pagoHoras - habitual.valorHorasCompensatorio), 63000);

  // Ocasional (Art. 180): subtracts 1.90x (133,000), leaving 0 surcharge
  const ocasional = calculatePayroll({ ...baseInput, compensatorioMode: 'ocasional' });
  assert.equal(Math.round(ocasional.valorHorasCompensatorio), 133000);
  assert.equal(Math.round(ocasional.pagoHoras - ocasional.valorHorasCompensatorio), 0);
});

test('getAdjacentQuincenaDate steps cleanly across half-months and year boundaries', () => {
  assert.equal(getAdjacentQuincenaDate('2026-08-01', 1), '2026-08-16');
  assert.equal(getAdjacentQuincenaDate('2026-08-16', 1), '2026-09-01');
  assert.equal(getAdjacentQuincenaDate('2026-12-16', 1), '2027-01-01');
  assert.equal(getAdjacentQuincenaDate('2026-08-16', -1), '2026-08-01');
  assert.equal(getAdjacentQuincenaDate('2026-08-01', -1), '2026-07-16');
  assert.equal(getAdjacentQuincenaDate('2027-01-01', -1), '2026-12-16');
});

test('formatCOPInput and parseCOPInput format and strip Colombian thousand separators', () => {
  assert.equal(formatCOPInput('1750905'), '1.750.905');
  assert.equal(formatCOPInput(''), '');
  assert.equal(parseCOPInput('1.750.905'), '1750905');
  assert.equal(parseCOPInput('$ 249.095'), '249095');
  assert.equal(parseCOPInput('abc'), '');
});

test('applyRotational2x2x2 builds 2 day (12h), 2 night (12h), 2 rest cycle and dayBreakdowns tracks extraPay', () => {
  const base = buildInitialDays('2026-08-01', { skipSundaysAndHolidays: false, startHour: 6 });
  const rotated = applyRotational2x2x2(base);
  assert.equal(rotated[0].worked, true);
  assert.equal(rotated[0].startHour, 6);
  assert.equal(rotated[0].endHour, 18);
  assert.equal(rotated[2].worked, true);
  assert.equal(rotated[2].startHour, 18);
  assert.equal(rotated[2].endHour, 6);
  assert.equal(rotated[4].worked, false);
  assert.equal(rotated[5].worked, false);
  assert.equal(rotated[6].worked, true);
  assert.equal(rotated[6].startHour, 6);

  const res = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    days: rotated,
  });
  // Day 0 (Sat Aug 1, 06:00-18:00, 12h on L-S -> 7h ord + 5h extra_diurna)
  const satBreakdown = res.dayBreakdowns['2026-08-01'];
  assert.equal(satBreakdown.hoursByType.ordinaria, 7);
  assert.equal(satBreakdown.hoursByType.extra_diurna, 5);
  assert.equal(Math.round(satBreakdown.extraPay), 62500);
});

test('URL state serialization round-trips core settings and custom day overrides', () => {
  const days = buildDaysForPreset('2026-08-01', 'office', {
    skipRestDays: true,
    skipSaturdays: true,
  });
  // Customize Tuesday 2026-08-04 to 08:00-19:00 with 1h lunch
  const customDays = days.map((d) =>
    d.date === '2026-08-04' ? { ...d, startHour: 8, endHour: 19, lunchHours: 1, numHours: 10 } : d
  );

  const original = {
    salaryMonth: '3500000',
    auxilioTransporte: '0',
    startDate: '2026-08-01',
    activePreset: 'office',
    skipRestDays: true,
    skipSaturdays: true,
    flexibleSchedule: true,
    compensatorio: '0',
    compensatorioMode: 'habitual',
    days: customDays,
  };

  const query = serializeStateToParams(original);
  const restored = deserializeStateFromParams(`?${query}`);
  assert.ok(restored);
  assert.equal(restored.salaryMonth, '3500000');
  assert.equal(restored.auxilioTransporte, '0');
  assert.equal(restored.startDate, '2026-08-01');
  assert.equal(restored.activePreset, 'office');
  assert.equal(restored.flexibleSchedule, true);

  const restoredTue = restored.days.find((d) => d.date === '2026-08-04');
  assert.equal(restoredTue.endHour, 19);
  assert.equal(restoredTue.numHours, 10);
});
