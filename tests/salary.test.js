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
  is2027HealthReformActive,
  getEmployeeHealthRate,
  listWorkedSlots,
  classifySlots,
  getDiasPeriodo,
  getDiasQuincena,
  getAdjacentPeriodDate,
  getAdjacentQuincenaDate,
  snapDateToPeriodStart,
  buildInitialDays,
  applyRotational2x2x2,
  calculatePayroll,
  ARL_RISK_RATES,
  calculateBenefitsAndEmployerCost,
  formatCOP,
  formatCOPInput,
  parseCOPInput,
  formatHalfHour,
  formatHours,
  getElapsedHours,
  crossesMidnight,
  getNetWorkedHours,
  buildPlainTextSummary,
  MANUAL_HOUR_KEYS,
  EMPTY_MANUAL_HOURS,
  normalizeInputMode,
  parseManualHourValue,
  sanitizeManualHourInput,
  normalizeManualHours,
  normalizeContractType,
  getPartTimeWeeklyBracket,
  getPeriodMonthlyFactor,
  applyPartTimeDaysPerWeek,
  clearAllDays,
} from '../src/lib/payroll.js';
import {
  buildDaysForPreset,
  serializeStateToParams,
  deserializeStateFromParams,
  saveStateToStorage,
  loadStateFromStorage,
  reconcileStoredStateForDate,
  STORAGE_KEY,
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

test('Ley 1846 de 2017 and Ley 2466 de 2025 night shift windows and Sunday/holiday surcharge schedule', () => {
  assert.equal(esHoraNocturna(new Date(2017, 6, 17, 21)), false);
  assert.equal(esHoraNocturna(new Date(2017, 6, 17, 22)), true);
  assert.equal(esHoraNocturna(new Date(2017, 6, 18, 21)), true);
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

test('classifySlots classifies daytime, night, overtime, and midnight-crossing holiday shifts', () => {
  const tueSlots = listWorkedSlots(new Date(2026, 7, 4), 18, 9, 0);
  const classifiedTue = classifySlots(tueSlots);
  assert.equal(classifiedTue[0], 'ordinaria'); // 18:00
  assert.equal(classifiedTue[2], 'recargo_nocturno'); // 19:00
  assert.equal(classifiedTue[13], 'recargo_nocturno'); // 00:30 (7th hour)
  assert.equal(classifiedTue[14], 'extra_nocturna'); // 01:00 (8th hour)
  assert.equal(classifiedTue[17], 'extra_nocturna'); // 02:30 (9th hour)

  const satToSunSlots = listWorkedSlots(new Date(2026, 7, 1), 20, 8, 0);
  const classifiedSat = classifySlots(satToSunSlots);
  assert.equal(classifiedSat[0], 'recargo_nocturno'); // Sat 20:00
  assert.equal(classifiedSat[7], 'recargo_nocturno'); // Sat 23:30
  assert.equal(classifiedSat[8], 'dominical_nocturna'); // Sun 00:00
  assert.equal(classifiedSat[13], 'dominical_nocturna'); // Sun 02:30
  assert.equal(classifiedSat[14], 'extra_dominical_nocturna'); // Sun 03:00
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

test('getLegalValuesForDate resolves 2015–2027 SMMLV and auxilio de transporte dynamically', () => {
  assert.deepEqual(getLegalValuesForDate(new Date(2015, 0, 15)), {
    year: 2015,
    requestedYear: 2015,
    isClamped: false,
    smmlv: 644350,
    auxilioTransporte: 74000,
  });
  assert.deepEqual(getLegalValuesForDate(new Date(2022, 5, 1)), {
    year: 2022,
    requestedYear: 2022,
    isClamped: false,
    smmlv: 1000000,
    auxilioTransporte: 117172,
  });
  assert.deepEqual(getLegalValuesForDate(new Date(2026, 5, 1)), {
    year: 2026,
    requestedYear: 2026,
    isClamped: false,
    smmlv: SMMLV_2026,
    auxilioTransporte: AUXILIO_TRANSPORTE_2026,
  });
  assert.deepEqual(getLegalValuesForDate(new Date(2027, 0, 1)), {
    year: 2027,
    requestedYear: 2027,
    isClamped: false,
    smmlv: SMMLV_2027,
    auxilioTransporte: AUXILIO_TRANSPORTE_2027,
  });
  // Clamping for out-of-range years
  const pre2015 = getLegalValuesForDate(new Date(2014, 0, 1));
  assert.equal(pre2015.year, 2015);
  assert.equal(pre2015.requestedYear, 2014);
  assert.equal(pre2015.isClamped, true);

  const post2027 = getLegalValuesForDate(new Date(2030, 0, 1));
  assert.equal(post2027.year, 2027);
  assert.equal(post2027.requestedYear, 2030);
  assert.equal(post2027.isClamped, true);

  // 2 SMMLV threshold uses 2027 SMMLV in 2027 (3,600,000 <= 2 * 1,927,746 = 3,855,492)
  const days2027 = buildInitialDays('2027-01-01', { skipSundaysAndHolidays: true, startHour: 6 });
  const res2027 = calculatePayroll({
    salaryMonth: 3600000,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    days: days2027,
  });
  assert.equal(res2027.legalValuesYear, 2027);
  assert.equal(res2027.legalValuesClamped, false);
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
  assert.equal(getFspRate(17 * SMMLV_2026, SMMLV_2026), 0.012);
  assert.equal(getFspRate(17.01 * SMMLV_2026, SMMLV_2026), 0.014);
  assert.equal(getFspRate(18 * SMMLV_2026, SMMLV_2026), 0.014);
  assert.equal(getFspRate(18.01 * SMMLV_2026, SMMLV_2026), 0.016);
  assert.equal(getFspRate(19 * SMMLV_2026, SMMLV_2026), 0.016);
  assert.equal(getFspRate(19.01 * SMMLV_2026, SMMLV_2026), 0.018);
  assert.equal(getFspRate(20 * SMMLV_2026, SMMLV_2026), 0.018);
  assert.equal(getFspRate(20.01 * SMMLV_2026, SMMLV_2026), 0.02);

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

test('novedades adjust basic pay, transport days, EPS 66.67% floor, and URL round-trip', () => {
  const days = buildInitialDays('2026-08-01', { skipSundaysAndHolidays: true, startHour: 6 });

  // 1 SMMLV worker with 3 days EPS sick leave: floor keeps EPS day at 1 SMMLV/30, 0 transport on those 3 days
  const smmlvEps = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    novedades: { incapacidadEps: 3 },
  });
  assert.equal(smmlvEps.diasBasicoOrdinario, 12);
  assert.equal(smmlvEps.diasTransporte, 12);
  assert.equal(Math.round(smmlvEps.pagoIncapEps), Math.round((SMMLV_2026 / 30) * 3));
  assert.equal(
    Math.round(smmlvEps.pagoDiasTransporte),
    Math.round((AUXILIO_TRANSPORTE_2026 / 30) * 12)
  );

  // Higher salary (3,000,000) with 2 days unpaid absence + 3 days EPS (66.67%) + 1 day ARL (100%)
  const mixed = calculatePayroll({
    salaryMonth: 3000000,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    novedades: { ausenciaNoRemunerada: 2, incapacidadEps: 3, incapacidadArl: 1 },
  });
  assert.equal(mixed.novedadesError, null);
  assert.equal(mixed.diasBasicoOrdinario, 9);
  assert.equal(mixed.diasTransporte, 9);
  assert.equal(Math.round(mixed.pagoDias), 900000);
  assert.equal(Math.round(mixed.pagoIncapEps), 200000); // 3 * 100,000 * 2/3
  assert.equal(Math.round(mixed.pagoIncapArl), 100000);

  // Exceeding 15 commercial days returns validation error
  const invalidNov = calculatePayroll({
    salaryMonth: 3000000,
    auxilioTransporteMonth: 0,
    days,
    novedades: { vacaciones: 16 },
  });
  assert.ok(invalidNov.novedadesError);

  // URL round-trip preserves novedades
  const query = serializeStateToParams({
    salaryMonth: '3000000',
    auxilioTransporte: '0',
    startDate: '2026-08-01',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    flexibleSchedule: false,
    compensatorio: '0',
    compensatorioMode: 'habitual',
    novedades: { ausenciaNoRemunerada: 1, incapacidadEps: 2, incapacidadArl: 0, vacaciones: 3 },
    days,
  });
  const restored = deserializeStateFromParams(`?${query}`);
  assert.deepEqual(restored.novedades, {
    ausenciaNoRemunerada: 1,
    incapacidadEps: 2,
    incapacidadArl: 0,
    vacaciones: 3,
  });
});

test('calculateBenefitsAndEmployerCost computes prestaciones, CST Art. 192 vacaciones base, and Art. 114-1 E.T. exoneration', () => {
  const days = buildInitialDays('2026-08-01', { skipSundaysAndHolidays: true, startHour: 6 });

  // Under 10 SMMLV with exoneration -> Salud empleador, SENA, ICBF = 0
  const lowPayroll = calculatePayroll({
    salaryMonth: 2000000,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
  });
  const lowCost = calculateBenefitsAndEmployerCost(lowPayroll, { arlRiskClass: 1, exonerated: true });
  assert.equal(lowCost.appliesExoneration, true);
  assert.equal(lowCost.aportesEmpleador.salud, 0);
  assert.equal(lowCost.aportesEmpleador.sena, 0);
  assert.equal(lowCost.aportesEmpleador.icbf, 0);
  assert.equal(Math.round(lowCost.aportesEmpleador.pension), 120000); // 12% of 1,000,000
  assert.equal(Math.round(lowCost.aportesEmpleador.caja), 40000); // 4% of 1,000,000
  assert.equal(
    Math.round(lowCost.aportesEmpleador.arl),
    Math.round(1000000 * ARL_RISK_RATES[1].rate)
  );
  // Vacaciones excludes transport allowance (1,000,000 / 24)
  assert.equal(Math.round(lowCost.prestaciones.vacaciones), Math.round(1000000 / 24));
  // Prima & Cesantías include transport allowance
  assert.equal(Math.round(lowCost.prestaciones.prima), Math.round(lowPayroll.totalDevengado / 12));

  // >= 10 SMMLV -> Exoneration does not apply even if exonerated=true
  const highPayroll = calculatePayroll({
    salaryMonth: 12 * SMMLV_2026,
    auxilioTransporteMonth: 0,
    days,
  });
  const highCost = calculateBenefitsAndEmployerCost(highPayroll, { arlRiskClass: 3, exonerated: true });
  assert.equal(highCost.appliesExoneration, false);
  assert.ok(highCost.aportesEmpleador.salud > 0);
  assert.ok(highCost.aportesEmpleador.sena > 0);
  assert.ok(highCost.aportesEmpleador.icbf > 0);
});

test('semanal (7-day) payroll computes 7/30 proration, FSP/IBC normalization, and weekly stepping', () => {
  assert.equal(snapDateToPeriodStart('2026-08-06', 'semanal'), '2026-08-03');
  assert.equal(snapDateToPeriodStart('2026-08-02', 'semanal'), '2026-07-27');
  assert.equal(getAdjacentPeriodDate('2026-08-03', 1, 'semanal'), '2026-08-10');
  assert.equal(getAdjacentPeriodDate('2026-08-03', -1, 'semanal'), '2026-07-27');
  assert.equal(getAdjacentPeriodDate('2026-12-28', 1, 'semanal'), '2027-01-04');

  // Week of Mon Aug 3 – Sun Aug 9, 2026 (Fri Aug 7 is Batalla de Boyacá holiday, Sun Aug 9 is Sunday)
  const days = buildInitialDays('2026-08-03', {
    periodType: 'semanal',
    skipSundaysAndHolidays: true,
    startHour: 6,
  });
  assert.equal(days.length, 7);
  assert.equal(days[0].date, '2026-08-03');
  assert.equal(days[6].date, '2026-08-09');
  assert.equal(days.filter((d) => d.worked).length, 5);

  const res = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    periodType: 'semanal',
  });
  assert.equal(res.periodType, 'semanal');
  assert.equal(res.diasPeriodo, 7);
  assert.equal(res.diasQuincena, 7);
  assert.equal(Math.round(res.pagoDias), Math.round((SMMLV_2026 / 30) * 7));
  assert.equal(
    Math.round(res.pagoDiasTransporte),
    Math.round((AUXILIO_TRANSPORTE_2026 / 30) * 7)
  );
  const expectedNet = ((SMMLV_2026 / 30) * 7) * 0.92 + (AUXILIO_TRANSPORTE_2026 / 30) * 7;
  assert.equal(Math.round(res.salarioTotal), Math.round(expectedNet));

  // 5 SMMLV weekly run still triggers 1% FSP via monthlyEquivalentIbc = (ibc / 7) * 30
  const highWeek = calculatePayroll({
    salaryMonth: 5 * SMMLV_2026,
    auxilioTransporteMonth: 0,
    days,
    periodType: 'semanal',
  });
  assert.equal(highWeek.fspRate, 0.01);
  assert.equal(Math.round(highWeek.monthlyEquivalentIbc), Math.round(5 * SMMLV_2026));

  // Exceeding 7 commercial days in novedades reports weekly validation error
  const invalidNov = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days,
    periodType: 'semanal',
    novedades: { vacaciones: 8 },
  });
  assert.ok(invalidNov.novedadesError?.includes('de la semana (7)'));
});

test('decadal (10-day) payroll enforces 3 commercial 10-day cuts per month across 28, 29, 30, and 31-day months', () => {
  assert.equal(snapDateToPeriodStart('2026-08-05', 'decadal'), '2026-08-01');
  assert.equal(snapDateToPeriodStart('2026-08-16', 'decadal'), '2026-08-11');
  assert.equal(snapDateToPeriodStart('2026-08-29', 'decadal'), '2026-08-21');

  assert.equal(getAdjacentPeriodDate('2026-12-01', 1, 'decadal'), '2026-12-11');
  assert.equal(getAdjacentPeriodDate('2026-12-11', 1, 'decadal'), '2026-12-21');
  assert.equal(getAdjacentPeriodDate('2026-12-21', 1, 'decadal'), '2027-01-01');
  assert.equal(getAdjacentPeriodDate('2027-01-01', -1, 'decadal'), '2026-12-21');
  assert.equal(getAdjacentPeriodDate('2026-12-21', -1, 'decadal'), '2026-12-11');
  assert.equal(getAdjacentPeriodDate('2026-12-11', -1, 'decadal'), '2026-12-01');

  // February 2026 (28 days): 3rd cut has 8 calendar days (Feb 21–28) but pays 10 commercial days
  const feb1 = buildInitialDays('2026-02-01', { periodType: 'decadal', skipSundaysAndHolidays: true });
  const feb2 = buildInitialDays('2026-02-11', { periodType: 'decadal', skipSundaysAndHolidays: true });
  const feb3 = buildInitialDays('2026-02-21', { periodType: 'decadal', skipSundaysAndHolidays: true });
  assert.equal(feb1.length, 10);
  assert.equal(feb2.length, 10);
  assert.equal(feb3.length, 8);

  // Leap February 2024 (29 days) and August 2026 (31 days): 3rd cut has 9 and 11 calendar days, 10 commercial days
  const leapFeb3 = buildInitialDays('2024-02-21', { periodType: 'decadal' });
  const aug3 = buildInitialDays('2026-08-21', { periodType: 'decadal' });
  assert.equal(leapFeb3.length, 9);
  assert.equal(aug3.length, 11);
  assert.equal(getDiasPeriodo(new Date(2024, 1, 21), 'decadal'), 10);
  assert.equal(getDiasPeriodo(new Date(2026, 7, 21), 'decadal'), 10);
  assert.equal(getDiasPeriodo(new Date(2026, 7, 25), 'decadal'), 6);

  const salary = 3000000;
  const r1 = calculatePayroll({ salaryMonth: salary, auxilioTransporteMonth: 0, days: feb1, periodType: 'decadal' });
  const r2 = calculatePayroll({ salaryMonth: salary, auxilioTransporteMonth: 0, days: feb2, periodType: 'decadal' });
  const r3 = calculatePayroll({ salaryMonth: salary, auxilioTransporteMonth: 0, days: feb3, periodType: 'decadal' });
  assert.equal(r1.diasPeriodo, 10);
  assert.equal(r2.diasPeriodo, 10);
  assert.equal(r3.diasPeriodo, 10);
  assert.equal(Math.round(r1.pagoDias + r2.pagoDias + r3.pagoDias), salary);
});

test('mensual (30-day) payroll handles 28/31-day months and mid-month July 2026 Ley 2101 statutory transition', () => {
  assert.equal(snapDateToPeriodStart('2026-08-16', 'mensual'), '2026-08-01');
  assert.equal(getAdjacentPeriodDate('2026-12-01', 1, 'mensual'), '2027-01-01');
  assert.equal(getAdjacentPeriodDate('2027-01-01', -1, 'mensual'), '2026-12-01');

  const febDays = buildInitialDays('2026-02-01', { periodType: 'mensual', skipSundaysAndHolidays: true });
  const augDays = buildInitialDays('2026-08-01', { periodType: 'mensual', skipSundaysAndHolidays: true });
  assert.equal(febDays.length, 28);
  assert.equal(augDays.length, 31);

  const febRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days: febDays,
    periodType: 'mensual',
  });
  const augRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days: augDays,
    periodType: 'mensual',
  });
  assert.equal(febRes.diasPeriodo, 30);
  assert.equal(augRes.diasPeriodo, 30);
  assert.equal(Math.round(febRes.pagoDias), SMMLV_2026);
  assert.equal(Math.round(augRes.pagoDias), SMMLV_2026);
  assert.equal(Math.round(augRes.pagoDiasTransporte), AUXILIO_TRANSPORTE_2026);

  // July 2026 monthly schedule crosses Ley 2101 transition on July 15 (8 h/day & 220 divisor -> 7 h/day & 210 divisor)
  const julyDays = buildInitialDays('2026-07-01', {
    periodType: 'mensual',
    skipSundaysAndHolidays: true,
    skipSaturdays: false,
    startHour: 6,
  });
  const july14 = julyDays.find((d) => d.date === '2026-07-14');
  const july15 = julyDays.find((d) => d.date === '2026-07-15');
  assert.equal(july14.numHours, 8);
  assert.equal(july15.numHours, 7);

  const julyRes = calculatePayroll({
    salaryMonth: 2310000,
    auxilioTransporteMonth: 0,
    days: julyDays,
    periodType: 'mensual',
  });
  assert.equal(julyRes.diasPeriodo, 30);
  assert.equal(julyRes.pagoHoras, 0); // 0 phantom overtime across mid-month transition
});

test('URL serialization preserves non-quincenal periodType and monthly day overrides beyond day 15 while keeping legacy URLs quincenal', () => {
  // Default quincenal omits pt parameter
  const defaultDays = buildDaysForPreset('2026-08-01', 'morning', {
    periodType: 'quincenal',
    skipRestDays: true,
    skipSaturdays: false,
  });
  const defaultQuery = serializeStateToParams({
    periodType: 'quincenal',
    salaryMonth: '2000000',
    auxilioTransporte: '0',
    startDate: '2026-08-01',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    flexibleSchedule: false,
    compensatorio: '0',
    compensatorioMode: 'habitual',
    days: defaultDays,
  });
  assert.equal(new URLSearchParams(defaultQuery).has('pt'), false);
  const legacyRestored = deserializeStateFromParams(`?${defaultQuery}`);
  assert.equal(legacyRestored.periodType, 'quincenal');
  assert.equal(legacyRestored.days.length, 15);

  // Mensual round-trips pt=mensual and custom override on day index 25 (2026-08-26)
  const monthDays = buildDaysForPreset('2026-08-01', 'office', {
    periodType: 'mensual',
    skipRestDays: true,
    skipSaturdays: true,
  });
  const customMonthDays = monthDays.map((d) =>
    d.date === '2026-08-26' ? { ...d, startHour: 8, endHour: 19, lunchHours: 1, numHours: 10 } : d
  );
  const monthQuery = serializeStateToParams({
    periodType: 'mensual',
    salaryMonth: '4200000',
    auxilioTransporte: '0',
    startDate: '2026-08-01',
    activePreset: 'office',
    skipRestDays: true,
    skipSaturdays: true,
    flexibleSchedule: false,
    compensatorio: '0',
    compensatorioMode: 'habitual',
    days: customMonthDays,
  });
  assert.equal(new URLSearchParams(monthQuery).get('pt'), 'mensual');

  const monthRestored = deserializeStateFromParams(`?${monthQuery}`);
  assert.equal(monthRestored.periodType, 'mensual');
  assert.equal(monthRestored.days.length, 31);
  const restoredAug26 = monthRestored.days.find((d) => d.date === '2026-08-26');
  assert.equal(restoredAug26.endHour, 19);
  assert.equal(restoredAug26.numHours, 10);
});

test('2027 Ley de Rescate Económico progressive employee health rates (Art. 25) apply from 2027-01-01', () => {
  const date2026 = new Date(2026, 11, 31);
  const date2027 = new Date(2027, 0, 1);

  assert.equal(is2027HealthReformActive(date2026), false);
  assert.equal(is2027HealthReformActive(date2027), true);

  // Pre-2027 stays flat 4% at any salary level
  assert.equal(getEmployeeHealthRate(25 * SMMLV_2026, SMMLV_2026, date2026), 0.04);

  // 2027 brackets (inclusive upper bounds)
  assert.equal(getEmployeeHealthRate(1 * SMMLV_2027, SMMLV_2027, date2027), 0.04);
  assert.equal(getEmployeeHealthRate(3 * SMMLV_2027, SMMLV_2027, date2027), 0.04);
  assert.equal(getEmployeeHealthRate(3.01 * SMMLV_2027, SMMLV_2027, date2027), 0.045);
  assert.equal(getEmployeeHealthRate(4 * SMMLV_2027, SMMLV_2027, date2027), 0.045);
  assert.equal(getEmployeeHealthRate(4.01 * SMMLV_2027, SMMLV_2027, date2027), 0.055);
  assert.equal(getEmployeeHealthRate(10 * SMMLV_2027, SMMLV_2027, date2027), 0.055);
  assert.equal(getEmployeeHealthRate(10.01 * SMMLV_2027, SMMLV_2027, date2027), 0.06);
  assert.equal(getEmployeeHealthRate(20 * SMMLV_2027, SMMLV_2027, date2027), 0.06);
  assert.equal(getEmployeeHealthRate(20.01 * SMMLV_2027, SMMLV_2027, date2027), 0.065);
  assert.equal(getEmployeeHealthRate(25 * SMMLV_2027, SMMLV_2027, date2027), 0.065);

  // Monthly 3.5 SMMLV ($6,747,111) in 2027 -> 4.5% on full IBC = $303,620
  const jan2027 = buildInitialDays('2027-01-01', { periodType: 'mensual', skipSundaysAndHolidays: true });
  const salary35 = 3.5 * SMMLV_2027;
  const res35 = calculatePayroll({
    salaryMonth: salary35,
    auxilioTransporteMonth: 0,
    days: jan2027,
    periodType: 'mensual',
  });
  assert.equal(res35.is2027HealthReform, true);
  assert.equal(res35.saludRate, 0.045);
  assert.equal(Math.round(res35.salud), 303620);

  const summary = buildPlainTextSummary(res35, '2027-01-01', '2027-01-31');
  assert.ok(summary.includes('Salud (4.5%)'));

  // Weekly 3 SMMLV exact boundary stays at 4% despite 7/30 proration
  const week2027 = buildInitialDays('2027-01-04', { periodType: 'semanal', skipSundaysAndHolidays: true });
  const res3Exact = calculatePayroll({
    salaryMonth: 3 * SMMLV_2027,
    auxilioTransporteMonth: 0,
    days: week2027,
    periodType: 'semanal',
  });
  assert.equal(res3Exact.saludRate, 0.04);
});

test('2027 Art. 114-1 E.T. employer exoneration (Art. 23) caps at 3 SMMLV with 15%/3%/5% marginal rates on excess', () => {
  const jan2027 = buildInitialDays('2027-01-01', { periodType: 'mensual', skipSundaysAndHolidays: true });

  // <= 3 SMMLV exonerated -> $0 employer salud, SENA, ICBF
  const pay3 = calculatePayroll({
    salaryMonth: 3 * SMMLV_2027,
    auxilioTransporteMonth: 0,
    days: jan2027,
    periodType: 'mensual',
  });
  const cost3 = calculateBenefitsAndEmployerCost(pay3, { arlRiskClass: 1, exonerated: true });
  assert.equal(cost3.exonerationMode, 'full');
  assert.equal(cost3.appliesExoneration, true);
  assert.equal(cost3.aportesEmpleador.salud, 0);
  assert.equal(cost3.aportesEmpleador.sena, 0);
  assert.equal(cost3.aportesEmpleador.icbf, 0);

  // 3.5 SMMLV ($6,747,111) exonerated -> excess over 3 SMMLV ($5,783,238) is $963,873
  // Salud = 15% ($144,581), SENA = 3% ($28,916), ICBF = 5% ($48,194)
  const pay35 = calculatePayroll({
    salaryMonth: 3.5 * SMMLV_2027,
    auxilioTransporteMonth: 0,
    days: jan2027,
    periodType: 'mensual',
  });
  const cost35 = calculateBenefitsAndEmployerCost(pay35, { arlRiskClass: 1, exonerated: true });
  assert.equal(cost35.exonerationMode, 'marginal_2027');
  assert.equal(cost35.appliesExoneration, false);
  assert.equal(Math.round(cost35.employerExcessIbc), 963873);
  assert.equal(Math.round(cost35.aportesEmpleador.salud), 144581);
  assert.equal(Math.round(cost35.aportesEmpleador.sena), 28916);
  assert.equal(Math.round(cost35.aportesEmpleador.icbf), 48194);

  // 12 SMMLV ($23,132,952) exonerated -> excess $17,349,714 * 15% = $2,602,457
  const pay12 = calculatePayroll({
    salaryMonth: 12 * SMMLV_2027,
    auxilioTransporteMonth: 0,
    days: jan2027,
    periodType: 'mensual',
  });
  const cost12 = calculateBenefitsAndEmployerCost(pay12, { arlRiskClass: 1, exonerated: true });
  assert.equal(cost12.exonerationMode, 'marginal_2027');
  assert.equal(Math.round(cost12.aportesEmpleador.salud), 2602457);

  // Non-exonerated employer pays flat 8.5% / 2% / 3% on full IBC
  const costNonExon = calculateBenefitsAndEmployerCost(pay35, { arlRiskClass: 1, exonerated: false });
  assert.equal(costNonExon.exonerationMode, 'none');
  assert.equal(Math.round(costNonExon.aportesEmpleador.salud), Math.round(pay35.ibc * 0.085));
  assert.equal(Math.round(costNonExon.aportesEmpleador.sena), Math.round(pay35.ibc * 0.02));
  assert.equal(Math.round(costNonExon.aportesEmpleador.icbf), Math.round(pay35.ibc * 0.03));
});

test('totals mode calculates all 7 hour categories with free decimals across semanal, decadal, quincenal, and mensual', () => {
  const salaryMonth = 2100000; // $10,000/h post 2026-07-15 (divisor 210)
  const manualHours = {
    recargo_nocturno: 2, // 0.35 -> 7,000
    extra_diurna: 1.25, // 1.25 -> 15,625
    extra_nocturna: 2.5, // 1.75 -> 43,750
    dominical_diurna: 3, // 1.90 -> 57,000
    extra_dominical_diurna: 0.75, // 2.15 -> 16,125
    dominical_nocturna: 1.5, // 2.25 -> 33,750
    extra_dominical_nocturna: 1, // 2.65 -> 26,500
  };
  const expectedPagoHoras = 7000 + 15625 + 43750 + 57000 + 16125 + 33750 + 26500; // 199,750

  const cases = [
    { periodType: 'semanal', startDate: '2026-08-03', dias: 7 },
    { periodType: 'decadal', startDate: '2026-08-01', dias: 10 },
    { periodType: 'quincenal', startDate: '2026-08-01', dias: 15 },
    { periodType: 'mensual', startDate: '2026-08-01', dias: 30 },
  ];

  for (const { periodType, startDate, dias } of cases) {
    const res = calculatePayroll({
      salaryMonth,
      auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
      periodType,
      inputMode: 'totals',
      manualHours,
      startDate,
    });

    assert.equal(res.inputMode, 'totals');
    assert.equal(res.diasPeriodo, dias);
    assert.equal(res.horasMensuales, 210);
    assert.equal(res.recargoDominicalPercent, 90);
    assert.equal(Math.round(res.salaryHour), 10000);
    assert.equal(res.sumTotalTipoHora.ordinaria, 0);
    assert.equal(res.sumTotalTipoHora.extra_diurna, 1.25);
    assert.equal(res.sumTotalTipoHora.extra_dominical_diurna, 0.75);
    assert.equal(res.totalHorasDominicales, 4.5);
    assert.equal(Math.round(res.pagoHoras), expectedPagoHoras);
    assert.equal(Math.round(res.pagoDias), Math.round((salaryMonth / 30) * dias));
    assert.equal(Math.round(res.pagoDiasTransporte), Math.round((AUXILIO_TRANSPORTE_2026 / 30) * dias));
    assert.equal(res.overtimePeriodExceeded, null);
    assert.equal(res.hasMidPeriodRuleChange, false);
  }
});

test('totals mode applies historical 2025 and future 2027 legal rules dynamically', () => {
  // 2025-08-01: divisor 220, recargo dominical 80% -> dominical_diurna = 1.80
  const res2025 = calculatePayroll({
    salaryMonth: 2200000,
    auxilioTransporteMonth: 0,
    periodType: 'mensual',
    inputMode: 'totals',
    startDate: '2025-08-01',
    manualHours: { dominical_diurna: 4, extra_dominical_nocturna: 2 },
  });
  assert.equal(res2025.horasMensuales, 220);
  assert.equal(res2025.recargoDominicalPercent, 80);
  assert.equal(Math.round(res2025.salaryHour), 10000);
  assert.equal(Math.round(res2025.pagoPorTipoHora.dominical_diurna), 4 * 10000 * 1.8);
  assert.equal(Math.round(res2025.pagoPorTipoHora.extra_dominical_nocturna), 2 * 10000 * 2.55);
  assert.equal(res2025.is2027HealthReform, false);

  // 2027-08-01: divisor 210, recargo dominical 100% -> dominical_diurna = 2.00 + 2027 health reform
  const res2027 = calculatePayroll({
    salaryMonth: 3.5 * SMMLV_2027,
    auxilioTransporteMonth: 0,
    periodType: 'mensual',
    inputMode: 'totals',
    startDate: '2027-08-01',
    manualHours: { dominical_diurna: 2, extra_diurna: 1 },
  });
  assert.equal(res2027.horasMensuales, 210);
  assert.equal(res2027.recargoDominicalPercent, 100);
  assert.equal(res2027.is2027HealthReform, true);
  assert.equal(res2027.saludRate, 0.045);
  assert.equal(Math.round(res2027.pagoPorTipoHora.dominical_diurna), Math.round(res2027.salaryHour * 2 * 2));
  assert.equal(Math.round(res2027.pagoPorTipoHora.extra_diurna), Math.round(res2027.salaryHour * 1.25));

  const employer2027 = calculateBenefitsAndEmployerCost(res2027, { arlRiskClass: 1, exonerated: true });
  assert.equal(employer2027.exonerationMode, 'marginal_2027');
  assert.ok(employer2027.aportesEmpleador.salud > 0);
});

test('totals mode integrates with novedades, compensatorio Art. 180/181, and employer vacaciones base', () => {
  const salaryMonth = 2100000; // 10,000/h, 70,000/day
  const manualHours = {
    recargo_nocturno: 10, // 35,000 -> included in vacaciones base
    extra_diurna: 4, // 50,000 -> excluded from vacaciones base
    dominical_diurna: 8, // 152,000 -> excluded from vacaciones base
  };

  const habitual = calculatePayroll({
    salaryMonth,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    periodType: 'quincenal',
    inputMode: 'totals',
    startDate: '2026-08-01',
    manualHours,
    compensatorio: 4,
    compensatorioMode: 'habitual',
    novedades: { ausenciaNoRemunerada: 1, vacaciones: 2 },
  });
  assert.equal(habitual.compensatorioError, null);
  assert.equal(habitual.diasBasicoOrdinario, 12);
  assert.equal(habitual.diasTransporte, 12);
  assert.equal(Math.round(habitual.valorHorasCompensatorio), 40000);

  const ocasional = calculatePayroll({
    salaryMonth,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    periodType: 'quincenal',
    inputMode: 'totals',
    startDate: '2026-08-01',
    manualHours,
    compensatorio: 4,
    compensatorioMode: 'ocasional',
    novedades: { ausenciaNoRemunerada: 1, vacaciones: 2 },
  });
  // Ocasional replaces 1 + 0.90 = 1.90 factor per hour -> 4 * 10,000 * 1.90 = 76,000
  assert.equal(Math.round(ocasional.valorHorasCompensatorio), 76000);

  // CST Art. 192: vacaciones provision includes pagoDias + pagoVacaciones + recargo_nocturno
  const cost = calculateBenefitsAndEmployerCost(habitual, { arlRiskClass: 1, exonerated: true });
  const expectedVacBase = habitual.pagoDias + habitual.pagoVacaciones + habitual.pagoPorTipoHora.recargo_nocturno;
  assert.equal(Math.round(cost.prestaciones.vacaciones), Math.round(expectedVacBase / 24));
});

test('totals mode detects proportional overtime caps and mid-period legal rule changes', () => {
  const capChecks = [
    { periodType: 'semanal', startDate: '2026-08-03', ok: 12, over: 12.5, limit: 12 },
    { periodType: 'decadal', startDate: '2026-08-01', ok: 17, over: 17.5, limit: 17.1 },
    { periodType: 'quincenal', startDate: '2026-08-01', ok: 25.5, over: 26, limit: 25.7 },
    { periodType: 'mensual', startDate: '2026-08-01', ok: 51, over: 51.5, limit: 51.4 },
  ];

  for (const { periodType, startDate, ok, over, limit } of capChecks) {
    const resOk = calculatePayroll({
      salaryMonth: 2100000,
      auxilioTransporteMonth: 0,
      periodType,
      inputMode: 'totals',
      startDate,
      manualHours: { extra_diurna: ok },
    });
    assert.equal(resOk.overtimePeriodExceeded, null);
    assert.equal(resOk.hasOvertimeCapWarning, false);

    const resOver = calculatePayroll({
      salaryMonth: 2100000,
      auxilioTransporteMonth: 0,
      periodType,
      inputMode: 'totals',
      startDate,
      manualHours: { extra_diurna: over },
    });
    assert.deepEqual(resOver.overtimePeriodExceeded, { hours: over, limit });
    assert.equal(resOver.hasOvertimeCapWarning, true);
  }

  // July 2026 monthly crosses the 2026-07-15 divisor transition (220 -> 210)
  const july2026 = calculatePayroll({
    salaryMonth: 2200000,
    auxilioTransporteMonth: 0,
    periodType: 'mensual',
    inputMode: 'totals',
    startDate: '2026-07-01',
    manualHours: { extra_diurna: 1 },
  });
  assert.equal(july2026.hasMidPeriodRuleChange, true);

  // June 2026 monthly has no divisor/recargo change
  const june2026 = calculatePayroll({
    salaryMonth: 2200000,
    auxilioTransporteMonth: 0,
    periodType: 'mensual',
    inputMode: 'totals',
    startDate: '2026-06-01',
    manualHours: { extra_diurna: 1 },
  });
  assert.equal(june2026.hasMidPeriodRuleChange, false);
});

test('URL serialization, localStorage persistence, and plain-text summary support totals mode cleanly', () => {
  const days = buildDaysForPreset('2026-08-01', 'morning', {
    periodType: 'mensual',
    skipRestDays: true,
    skipSaturdays: false,
  });
  const manualHours = {
    recargo_nocturno: 3,
    extra_diurna: 1.5,
    extra_nocturna: 0,
    dominical_diurna: 4.25,
    extra_dominical_diurna: 0,
    dominical_nocturna: 2,
    extra_dominical_nocturna: 0.5,
  };

  // Totals mode URL uses compact m=totals and mh=... and omits daily-only params
  const totalsQuery = serializeStateToParams({
    periodType: 'mensual',
    inputMode: 'totals',
    manualHours,
    salaryMonth: '2100000',
    auxilioTransporte: '0',
    startDate: '2026-08-01',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    days,
  });
  assert.ok(totalsQuery.includes('m=totals'));
  assert.ok(totalsQuery.includes('mh=3%3A1.5%3A0%3A4.25%3A0%3A2%3A0.5'));
  assert.ok(!totalsQuery.includes('&p='));
  assert.ok(!totalsQuery.includes('&sr='));
  assert.ok(!totalsQuery.includes('&o='));

  const parsedTotals = deserializeStateFromParams(`?${totalsQuery}`);
  assert.equal(parsedTotals.inputMode, 'totals');
  assert.equal(parsedTotals.periodType, 'mensual');
  assert.deepEqual(parsedTotals.manualHours, manualHours);
  assert.equal(parsedTotals.days.length, 31); // still hydrated for switching back to daily

  // Daily mode URL does not emit m or mh
  const dailyQuery = serializeStateToParams({
    periodType: 'quincenal',
    inputMode: 'daily',
    manualHours,
    salaryMonth: '2100000',
    auxilioTransporte: '0',
    startDate: '2026-08-01',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    days: days.slice(0, 15),
  });
  assert.ok(!dailyQuery.includes('m='));
  assert.ok(!dailyQuery.includes('mh='));
  const parsedDaily = deserializeStateFromParams(`?${dailyQuery}`);
  assert.equal(parsedDaily.inputMode, 'daily');
  assert.deepEqual(parsedDaily.manualHours, EMPTY_MANUAL_HOURS);

  // localStorage persistence round-trip and legacy backward compatibility
  const store = new Map();
  const mockStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };

  saveStateToStorage({
    periodType: 'decadal',
    inputMode: 'totals',
    manualHours,
    startDate: '2026-08-01',
    days: days.slice(0, 10),
  }, mockStorage);
  const loaded = loadStateFromStorage(mockStorage);
  assert.equal(loaded.inputMode, 'totals');
  assert.deepEqual(loaded.manualHours, manualHours);

  // Legacy payload without inputMode/manualHours defaults cleanly
  store.set(STORAGE_KEY, JSON.stringify({
    periodType: 'quincenal',
    startDate: '2026-08-01',
    days: days.slice(0, 15),
  }));
  const loadedLegacy = loadStateFromStorage(mockStorage);
  assert.equal(loadedLegacy.inputMode, 'daily');
  assert.deepEqual(loadedLegacy.manualHours, EMPTY_MANUAL_HOURS);

  // Plain-text summary marks totals mode while keeping daily mode unchanged
  const totalsPayroll = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    periodType: 'mensual',
    inputMode: 'totals',
    manualHours,
    startDate: '2026-08-01',
  });
  const totalsSummary = buildPlainTextSummary(totalsPayroll, '2026-08-01', '2026-08-31');
  assert.ok(totalsSummary.startsWith('Desprendible estimado · Mensual · Totales (2026-08-01 a 2026-08-31)'));
  assert.ok(totalsSummary.includes('Hora extra diurna (1.5 h)'));
  assert.ok(totalsSummary.includes('Dominical / festivo diurno (4.25 h)'));

  const dailyPayroll = calculatePayroll({
    salaryMonth: 2100000,
    auxilioTransporteMonth: 0,
    periodType: 'mensual',
    days,
  });
  const dailySummary = buildPlainTextSummary(dailyPayroll, '2026-08-01', '2026-08-31');
  assert.ok(dailySummary.startsWith('Desprendible estimado · Mensual (2026-08-01 a 2026-08-31)'));
  assert.equal(MANUAL_HOUR_KEYS.length, 7);
});

test('por_dias with 0 worked days evaluates devengado, PILA, and employer cost to $0', () => {
  const days = clearAllDays(
    buildDaysForPreset('2026-08-03', 'morning', {
      periodType: 'semanal',
      skipRestDays: true,
      skipSaturdays: false,
    })
  );
  const res = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    periodType: 'semanal',
    contractType: 'por_dias',
    dailySalary: 58364,
  });
  const cost = calculateBenefitsAndEmployerCost(res, { arlRiskClass: 1, exonerated: false });

  assert.equal(res.contractType, 'por_dias');
  assert.equal(res.workedDaysInPeriod, 0);
  assert.equal(res.monthlyWorkedDays, 0);
  assert.equal(res.socialSecurityScheme, 'none');
  assert.equal(res.pagoDias, 0);
  assert.equal(res.pagoDescansoDominical, 0);
  assert.equal(res.pagoDiasTransporte, 0);
  assert.equal(res.totalDevengado, 0);
  assert.equal(res.totalDeducciones, 0);
  assert.equal(res.salarioTotal, 0);
  assert.equal(cost.aportesEmpleador.total, 0);
  assert.equal(cost.pilaMensual, null);
  assert.equal(cost.costoTotalEmpresa, 0);
});

test('por_dias 1 day/week (semanal) computes weekly pay, +1/6 rest, transport, and 1-week Cotizante 51 PILA', () => {
  const dailySalary = Math.round(SMMLV_2026 / 30); // 58,364
  const weekDays = applyPartTimeDaysPerWeek(
    buildDaysForPreset('2026-08-03', 'morning', {
      periodType: 'semanal',
      skipRestDays: true,
      skipSaturdays: false,
    }),
    1
  );

  const res = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days: weekDays,
    periodType: 'semanal',
    contractType: 'por_dias',
    dailySalary,
    includeProportionalSundayRest: true,
    hasSubsidizedOrBeneficiaryHealth: true,
  });
  const cost = calculateBenefitsAndEmployerCost(res, { arlRiskClass: 1, exonerated: true });

  assert.equal(res.workedDaysInPeriod, 1);
  assert.equal(res.ordinaryWorkedDaysInPeriod, 1);
  assert.equal(res.pagoHoras, 0); // 8h shift (08:00-17:00, 1h lunch) produces $0 phantom overtime post-July 2026
  assert.equal(Math.round(res.pagoDias), 58364);
  assert.equal(Math.round(res.pagoDescansoDominical), Math.round(58364 / 6)); // 9,727
  assert.equal(Math.round(res.pagoDiasTransporte), Math.round(AUXILIO_TRANSPORTE_2026 / 30)); // 8,303

  // Projected 1 * 4 = 4 days/month -> 1 week bracket (1/4 SMMLV = 437,726)
  assert.equal(res.monthlyWorkedDays, 4);
  assert.equal(res.monthlyWorkedDaysProjected, 4);
  assert.equal(res.monthlyWorkedDaysIsOverride, false);
  assert.equal(res.socialSecurityScheme, 'cotizante51');
  assert.equal(res.partTimeBracket.weeks, 1);
  assert.equal(Math.round(res.monthlyPila.ibc), 437726);
  assert.equal(Math.round(res.monthlyPila.arlIbc), SMMLV_2026);
  assert.equal(res.monthlyPila.salud, 0);
  assert.equal(Math.round(res.monthlyPila.pension), 17509);
  assert.equal(Math.round(cost.pilaMensual.empleador.pension), 52527);
  assert.equal(Math.round(cost.pilaMensual.empleador.caja), 17509);
  assert.equal(Math.round(cost.pilaMensual.empleador.arl), 9140); // full 1 SMMLV * 0.522%
  assert.equal(cost.pilaMensual.empleador.salud, 0);
  assert.equal(cost.pilaMensual.empleador.sena, 0);
  assert.equal(cost.pilaMensual.empleador.icbf, 0);
  assert.equal(Math.round(cost.pilaMensual.totalPila), 96685);

  // Weekly proportional retention = 1/4 of monthly employee pension
  assert.equal(res.periodPilaRatio, 0.25);
  assert.equal(Math.round(res.pension), 4377);
  assert.equal(res.salud, 0);
  assert.equal(Math.round(cost.aportesEmpleador.arl), Math.round(9140 * 0.25));

  // Summary mentions por días and monthly PILA
  const summary = buildPlainTextSummary(res, '2026-08-03', '2026-08-09', cost);
  assert.ok(summary.includes('Trabajo por días'));
  assert.ok(summary.includes('Descanso dominical proporcional +1/6'));
  assert.ok(summary.includes('PLANILLA PILA MENSUAL (Cotizante 51'));
  assert.ok(summary.includes(formatCOP(96685)));
});

test('por_dias 2 days/week (semanal & mensual) matches UGPP 2026 2-week bracket figures', () => {
  const dailySalary = Math.round(SMMLV_2026 / 30);

  // Weekly: 2 days -> projected 8 days/month
  const weekDays = applyPartTimeDaysPerWeek(
    buildDaysForPreset('2026-08-03', 'morning', { periodType: 'semanal' }),
    2
  );
  const weekRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days: weekDays,
    periodType: 'semanal',
    contractType: 'por_dias',
    dailySalary,
  });
  const weekCost = calculateBenefitsAndEmployerCost(weekRes, { arlRiskClass: 1 });
  assert.equal(weekRes.monthlyWorkedDays, 8);
  assert.equal(weekRes.partTimeBracket.weeks, 2);
  assert.equal(Math.round(weekRes.monthlyPila.ibc), 875453);
  assert.equal(Math.round(weekRes.monthlyPila.pension), 35018);
  assert.equal(Math.round(weekCost.pilaMensual.empleador.pension), 105054);
  assert.equal(Math.round(weekCost.pilaMensual.empleador.caja), 35018);
  assert.equal(Math.round(weekCost.pilaMensual.empleador.arl), 9140);
  assert.equal(Math.round(weekCost.pilaMensual.totalPila), 184230);

  // Monthly: exactly 8 worked days
  const monthBase = buildDaysForPreset('2026-08-01', null, { periodType: 'mensual' });
  const aug8Days = monthBase.map((d, idx) =>
    [2, 4, 9, 11, 16, 18, 23, 25].includes(idx)
      ? { ...d, worked: true, startHour: 8, endHour: 17, lunchHours: 1, numHours: 8 }
      : { ...d, worked: false, numHours: 0 }
  );
  const monthRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days: aug8Days,
    periodType: 'mensual',
    contractType: 'por_dias',
    dailySalary,
  });
  const monthCost = calculateBenefitsAndEmployerCost(monthRes, { arlRiskClass: 1 });
  assert.equal(monthRes.workedDaysInPeriod, 8);
  assert.equal(monthRes.monthlyWorkedDays, 8);
  assert.equal(monthRes.periodPilaRatio, 1);
  assert.equal(Math.round(monthRes.pension), 35018);
  assert.equal(Math.round(monthCost.aportesEmpleador.total), 149212);
  assert.equal(Math.round(monthCost.pilaMensual.totalPila), 184230);
});

test('por_dias supports monthlyWorkedDaysOverride, Sunday rest toggle, ordinary Saturdays, and surcharge-only Sundays', () => {
  const dailySalary = 60000;
  // Mon Aug 3 – Sun Aug 9, 2026
  const weekBase = clearAllDays(buildDaysForPreset('2026-08-03', 'morning', { periodType: 'semanal' }));

  // Override: 1 day checked in week, but 9 days/month -> jumps to 2-week bracket and prorates retention by 1/9
  const oneDay = weekBase.map((d) =>
    d.date === '2026-08-05' ? { ...d, worked: true, startHour: 8, endHour: 17, lunchHours: 1, numHours: 8 } : d
  );
  const overridden = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days: oneDay,
    periodType: 'semanal',
    contractType: 'por_dias',
    dailySalary,
    includeProportionalSundayRest: false,
    monthlyWorkedDaysOverride: '9',
  });
  const overriddenCost = calculateBenefitsAndEmployerCost(overridden, { arlRiskClass: 1 });
  assert.equal(overridden.pagoDescansoDominical, 0);
  assert.equal(overriddenCost.prestaciones.vacaciones, 60000 / 24);
  assert.equal(overridden.monthlyWorkedDays, 9);
  assert.equal(overridden.monthlyWorkedDaysIsOverride, true);
  assert.equal(overridden.partTimeBracket.weeks, 2);
  assert.ok(Math.abs(overridden.periodPilaRatio - 1 / 9) < 1e-9);
  assert.equal(Math.round(overridden.pension), Math.round(overridden.monthlyPila.pension / 9));

  // With proportional Sunday rest ON, baseVacaciones includes pagoDescansoDominical
  const withRest = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days: oneDay,
    periodType: 'semanal',
    contractType: 'por_dias',
    dailySalary,
    includeProportionalSundayRest: true,
  });
  const withRestCost = calculateBenefitsAndEmployerCost(withRest, { arlRiskClass: 1 });
  assert.equal(withRest.pagoDescansoDominical, 10000);
  assert.equal(withRestCost.prestaciones.vacaciones, 70000 / 24);

  // Worked Saturday is ordinary (NOT forced overtime)
  const satOnly = weekBase.map((d) =>
    d.date === '2026-08-08' ? { ...d, worked: true, startHour: 8, endHour: 17, lunchHours: 1, numHours: 8 } : d
  );
  const satRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days: satOnly,
    periodType: 'semanal',
    contractType: 'por_dias',
    dailySalary,
  });
  assert.equal(satRes.sumTotalTipoHora.ordinaria, 8);
  assert.equal(satRes.sumTotalTipoHora.extra_diurna, 0);
  assert.equal(satRes.pagoHoras, 0);

  // Worked Sunday adds ONLY the 0.90x surcharge (no double-counting 1.0x base)
  const sunOnly = weekBase.map((d) =>
    d.date === '2026-08-09' ? { ...d, worked: true, startHour: 8, endHour: 17, lunchHours: 1, numHours: 8 } : d
  );
  const sunRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days: sunOnly,
    periodType: 'semanal',
    contractType: 'por_dias',
    dailySalary,
  });
  assert.equal(sunRes.workedDaysInPeriod, 1);
  assert.equal(sunRes.ordinaryWorkedDaysInPeriod, 0);
  assert.equal(sunRes.pagoDescansoDominical, 0);
  assert.equal(sunRes.sumTotalTipoHora.dominical_diurna, 8);
  const expectedHourRate = (dailySalary * 30) / 210;
  assert.equal(Math.round(sunRes.pagoPorTipoHora.dominical_diurna), Math.round(expectedHourRate * 0.9 * 8));
});

test('por_dias falls back to Régimen Contributivo with 1 SMMLV floor when earnings >= SMMLV, no subsidized health, or 30 days', () => {
  const monthBase = clearAllDays(buildDaysForPreset('2026-08-01', null, { periodType: 'mensual' }));
  const fourDays = monthBase.map((d, idx) =>
    [4, 11, 18, 25].includes(idx)
      ? { ...d, worked: true, startHour: 8, endHour: 17, lunchHours: 1, numHours: 8 }
      : d
  );

  // Case A: high daily wage -> 4 days * 500,000 * 7/6 >= 1 SMMLV
  const highDaily = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days: fourDays,
    periodType: 'mensual',
    contractType: 'por_dias',
    dailySalary: 500000,
    hasSubsidizedOrBeneficiaryHealth: true,
  });
  assert.equal(highDaily.socialSecurityScheme, 'contributivo');
  assert.equal(highDaily.contributivoReason, 'earns_smmlv_or_more');
  assert.equal(highDaily.saludRate, 0.04);
  assert.ok(highDaily.salud > 0);
  assert.equal(highDaily.monthlyPila.ibcFlooredToSmmlv, false);

  // Case B: low earnings but NOT subsidized/beneficiary -> Contributivo floored to 1 SMMLV
  const noSubsidized = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days: fourDays,
    periodType: 'mensual',
    contractType: 'por_dias',
    dailySalary: 60000,
    hasSubsidizedOrBeneficiaryHealth: false,
  });
  assert.equal(noSubsidized.socialSecurityScheme, 'contributivo');
  assert.equal(noSubsidized.contributivoReason, 'no_subsidized_health');
  assert.equal(noSubsidized.monthlyPila.ibc, SMMLV_2026);
  assert.equal(noSubsidized.monthlyPila.ibcFlooredToSmmlv, true);
  assert.equal(Math.round(noSubsidized.salud), Math.round(SMMLV_2026 * 0.04));

  // Case C: 30 worked days -> full month Contributivo
  const thirtyDays = monthBase.slice(0, 30).map((d) => ({
    ...d,
    worked: true,
    startHour: 8,
    endHour: 17,
    lunchHours: 1,
    numHours: 8,
  }));
  const fullDays = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: 0,
    days: thirtyDays,
    periodType: 'mensual',
    contractType: 'por_dias',
    dailySalary: 40000,
    includeProportionalSundayRest: false,
    hasSubsidizedOrBeneficiaryHealth: true,
  });
  assert.equal(fullDays.socialSecurityScheme, 'contributivo');
  assert.equal(fullDays.contributivoReason, 'full_month_days');
  assert.equal(fullDays.monthlyPila.ibc, SMMLV_2026);
});

test('por_dias works in totals mode and round-trips URL and localStorage cleanly without affecting legacy URLs', () => {
  const dailySalary = Math.round(SMMLV_2026 / 30);
  const res = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    periodType: 'mensual',
    inputMode: 'totals',
    contractType: 'por_dias',
    dailySalary,
    manualWorkedDays: 8,
    manualHours: { dominical_diurna: 4 },
    startDate: '2026-08-01',
  });
  assert.equal(res.workedDaysInPeriod, 8);
  assert.equal(res.socialSecurityScheme, 'cotizante51');
  assert.equal(res.partTimeBracket.weeks, 2);
  // Surcharge-only 0.90x in por_dias totals mode
  const expectedHourRate = (dailySalary * 30) / 210;
  assert.equal(Math.round(res.pagoPorTipoHora.dominical_diurna), Math.round(expectedHourRate * 0.9 * 4));

  // URL round-trip for por_dias daily mode
  const weekDays = applyPartTimeDaysPerWeek(
    buildDaysForPreset('2026-08-03', null, { periodType: 'semanal' }),
    2
  );
  const ptQuery = serializeStateToParams({
    periodType: 'semanal',
    inputMode: 'daily',
    contractType: 'por_dias',
    dailySalary: '60000',
    includeProportionalSundayRest: false,
    hasSubsidizedOrBeneficiaryHealth: false,
    monthlyWorkedDaysOverride: '10',
    auxilioTransporte: '249095',
    startDate: '2026-08-03',
    activePreset: null,
    skipRestDays: true,
    skipSaturdays: false,
    days: weekDays,
  });
  assert.ok(ptQuery.includes('ct=por_dias'));
  assert.ok(ptQuery.includes('ds=60000'));
  assert.ok(ptQuery.includes('srp=0'));
  assert.ok(ptQuery.includes('hs=0'));
  assert.ok(ptQuery.includes('md=10'));

  const restored = deserializeStateFromParams(`?${ptQuery}`);
  assert.equal(restored.contractType, 'por_dias');
  assert.equal(restored.dailySalary, '60000');
  assert.equal(restored.includeProportionalSundayRest, false);
  assert.equal(restored.hasSubsidizedOrBeneficiaryHealth, false);
  assert.equal(restored.monthlyWorkedDaysOverride, '10');
  assert.equal(restored.days.filter((d) => d.worked).length, 2);

  // Legacy full-time URL omits ct and restores tiempo_completo
  const ftDays = buildDaysForPreset('2026-08-01', 'morning', { periodType: 'quincenal' });
  const ftQuery = serializeStateToParams({
    periodType: 'quincenal',
    inputMode: 'daily',
    contractType: 'tiempo_completo',
    salaryMonth: String(SMMLV_2026),
    auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
    startDate: '2026-08-01',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    days: ftDays,
  });
  assert.ok(!ftQuery.includes('ct='));
  assert.ok(!ftQuery.includes('ds='));
  assert.equal(deserializeStateFromParams(`?${ftQuery}`).contractType, 'tiempo_completo');
  assert.equal(normalizeContractType(undefined), 'tiempo_completo');

  // localStorage round-trip and legacy default
  const store = new Map();
  const mockStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };
  saveStateToStorage(
    {
      periodType: 'semanal',
      inputMode: 'totals',
      contractType: 'por_dias',
      dailySalary: '60000',
      includeProportionalSundayRest: false,
      hasSubsidizedOrBeneficiaryHealth: true,
      monthlyWorkedDaysOverride: '8',
      manualWorkedDays: '2',
      startDate: '2026-08-03',
      days: weekDays,
    },
    mockStorage
  );
  const loadedPt = loadStateFromStorage(mockStorage);
  assert.equal(loadedPt.contractType, 'por_dias');
  assert.equal(loadedPt.dailySalary, '60000');
  assert.equal(loadedPt.includeProportionalSundayRest, false);
  assert.equal(loadedPt.hasSubsidizedOrBeneficiaryHealth, true);
  assert.equal(loadedPt.monthlyWorkedDaysOverride, '8');
  assert.equal(loadedPt.manualWorkedDays, '2');

  store.set(
    STORAGE_KEY,
    JSON.stringify({ periodType: 'quincenal', startDate: '2026-08-01', days: ftDays })
  );
  const loadedLegacy = loadStateFromStorage(mockStorage);
  assert.equal(loadedLegacy.contractType, 'tiempo_completo');
  assert.equal(loadedLegacy.includeProportionalSundayRest, true);
  assert.equal(loadedLegacy.hasSubsidizedOrBeneficiaryHealth, true);
});

test('cross-year weekly period resolves settlement-year legal values and flags belowMinMonthlyWage', () => {
  const days = buildInitialDays('2026-12-28', {
    periodType: 'semanal',
    skipSundaysAndHolidays: true,
    startHour: 6,
  });
  assert.equal(days[0].date, '2026-12-28');
  assert.equal(days[days.length - 1].date, '2027-01-03');

  // Daily mode with 2026 SMMLV on cross-year week closing in 2027
  const dailyRes = calculatePayroll({
    salaryMonth: SMMLV_2026,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2026,
    days,
    periodType: 'semanal',
    startDate: '2026-12-28',
  });
  assert.equal(dailyRes.legalValuesYear, 2027);
  assert.equal(dailyRes.smmlv, SMMLV_2027);
  assert.equal(dailyRes.auxilioTransporteLegal, AUXILIO_TRANSPORTE_2027);
  assert.equal(dailyRes.is2027HealthReform, true);
  assert.equal(dailyRes.crossesYearBoundary, true);
  assert.equal(dailyRes.belowMinMonthlyWage, true);

  // At 2027 SMMLV, belowMinMonthlyWage clears
  const dailyRes2027 = calculatePayroll({
    salaryMonth: SMMLV_2027,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    days,
    periodType: 'semanal',
    startDate: '2026-12-28',
  });
  assert.equal(dailyRes2027.belowMinMonthlyWage, false);

  // Totals mode (empty days array) resolves period end date from startDate + periodType
  const totalsRes = calculatePayroll({
    salaryMonth: SMMLV_2027,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    periodType: 'semanal',
    inputMode: 'totals',
    startDate: '2026-12-28',
    manualHours: { ...EMPTY_MANUAL_HOURS, extra_diurna: 2 },
  });
  assert.equal(totalsRes.legalValuesYear, 2027);
  assert.equal(totalsRes.smmlv, SMMLV_2027);
  assert.equal(totalsRes.auxilioTransporteLegal, AUXILIO_TRANSPORTE_2027);
  assert.equal(totalsRes.is2027HealthReform, true);
  assert.equal(totalsRes.crossesYearBoundary, true);

  // Intra-year period does not flag crossesYearBoundary
  const janQuincena = buildInitialDays('2027-01-01', {
    periodType: 'quincenal',
    skipSundaysAndHolidays: true,
  });
  const qRes = calculatePayroll({
    salaryMonth: SMMLV_2027,
    auxilioTransporteMonth: AUXILIO_TRANSPORTE_2027,
    days: janQuincena,
    periodType: 'quincenal',
    startDate: '2027-01-01',
  });
  assert.equal(qRes.crossesYearBoundary, false);
  assert.equal(qRes.belowMinMonthlyWage, false);
});

test('saveStateToStorage stamps savedAt and reconcileStoredStateForDate handles Jan 1 year rollover safely', () => {
  const jan1_2027 = new Date(2027, 0, 1);
  const store = new Map();
  const mockStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  };

  // Explicit now parameter stamps savedAt
  const baseDays2026 = buildDaysForPreset('2026-12-16', 'morning', {
    periodType: 'quincenal',
    skipRestDays: true,
    skipSaturdays: false,
  });
  saveStateToStorage(
    {
      periodType: 'quincenal',
      contractType: 'tiempo_completo',
      salaryMonth: String(SMMLV_2026),
      auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
      dailySalary: String(Math.round(SMMLV_2026 / 30)),
      startDate: '2026-12-16',
      activePreset: 'morning',
      skipRestDays: true,
      skipSaturdays: false,
      days: baseDays2026,
    },
    mockStorage,
    new Date(2026, 11, 28)
  );
  const saved = loadStateFromStorage(mockStorage);
  assert.equal(saved.savedAt, '2026-12-28');

  // Legacy 2026 payload without savedAt rolls forward across all 4 period types
  const expectedStartByPeriod = {
    semanal: '2026-12-28',
    decadal: '2027-01-01',
    quincenal: '2027-01-01',
    mensual: '2027-01-01',
  };
  for (const periodType of ['semanal', 'decadal', 'quincenal', 'mensual']) {
    const legacyDays = buildDaysForPreset('2026-12-01', 'morning', {
      periodType,
      skipRestDays: true,
      skipSaturdays: false,
    });
    store.set(
      STORAGE_KEY,
      JSON.stringify({
        periodType,
        contractType: 'tiempo_completo',
        salaryMonth: String(SMMLV_2026),
        auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
        dailySalary: String(Math.round(SMMLV_2026 / 30)),
        startDate: '2026-12-01',
        activePreset: 'morning',
        skipRestDays: true,
        skipSaturdays: false,
        novedades: { ausenciaNoRemunerada: 2, incapacidadEps: 0, incapacidadArl: 0, vacaciones: 0 },
        compensatorio: '4',
        manualHours: { ...EMPTY_MANUAL_HOURS, extra_diurna: 3 },
        days: legacyDays,
      })
    );
    const loaded = loadStateFromStorage(mockStorage);
    assert.equal(loaded.savedAt, null);
    const { state: rolled, rolledOverFromYear } = reconcileStoredStateForDate(loaded, jan1_2027);
    assert.equal(rolledOverFromYear, 2026);
    assert.equal(rolled.startDate, expectedStartByPeriod[periodType]);
    assert.equal(rolled.salaryMonth, String(SMMLV_2027));
    assert.equal(rolled.auxilioTransporte, String(AUXILIO_TRANSPORTE_2027));
    assert.equal(rolled.dailySalary, String(Math.round(SMMLV_2027 / 30)));
    assert.equal(rolled.savedAt, '2027-01-01');
    assert.equal(rolled.compensatorio, '0');
    assert.equal(rolled.novedades.ausenciaNoRemunerada, 0);
    assert.equal(rolled.manualHours.extra_diurna, 0);

    const payroll = calculatePayroll({
      salaryMonth: Number(rolled.salaryMonth),
      auxilioTransporteMonth: Number(rolled.auxilioTransporte),
      days: rolled.days,
      periodType,
      startDate: rolled.startDate,
    });
    assert.equal(payroll.legalValuesYear, 2027);
    assert.equal(payroll.smmlv, SMMLV_2027);
    assert.equal(payroll.is2027HealthReform, true);
  }

  // Legacy por_dias payload rolls forward and updates daily minimum + worked day count
  const ptDays2026 = applyPartTimeDaysPerWeek(
    clearAllDays(
      buildDaysForPreset('2026-12-01', null, {
        periodType: 'mensual',
        skipRestDays: true,
        skipSaturdays: false,
      })
    ),
    2
  );
  store.set(
    STORAGE_KEY,
    JSON.stringify({
      periodType: 'mensual',
      contractType: 'por_dias',
      dailySalary: String(Math.round(SMMLV_2026 / 30)),
      salaryMonth: String(SMMLV_2026),
      auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
      monthlyWorkedDaysOverride: '6',
      manualWorkedDays: '8',
      partTimeDaysPerWeek: 2,
      startDate: '2026-12-01',
      activePreset: null,
      skipRestDays: true,
      skipSaturdays: false,
      days: ptDays2026,
    })
  );
  const ptRolled = reconcileStoredStateForDate(loadStateFromStorage(mockStorage), jan1_2027);
  assert.equal(ptRolled.rolledOverFromYear, 2026);
  assert.equal(ptRolled.state.startDate, '2027-01-01');
  assert.equal(ptRolled.state.dailySalary, String(Math.round(SMMLV_2027 / 30)));
  assert.equal(ptRolled.state.auxilioTransporte, String(AUXILIO_TRANSPORTE_2027));
  assert.equal(ptRolled.state.monthlyWorkedDaysOverride, '');
  assert.equal(ptRolled.state.partTimeDaysPerWeek, 2);
  assert.equal(
    Number(ptRolled.state.manualWorkedDays),
    ptRolled.state.days.filter((d) => d.worked && getNetWorkedHours(d) > 0).length
  );

  // Prior-year savedAt with custom salary rolls period forward, preserves custom salary, upgrades legal auxilio
  const customRoll = reconcileStoredStateForDate(
    {
      ...saved,
      salaryMonth: '3000000',
      auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
      dailySalary: '100000',
    },
    jan1_2027
  );
  assert.equal(customRoll.rolledOverFromYear, 2026);
  assert.equal(customRoll.state.startDate, '2027-01-01');
  assert.equal(customRoll.state.salaryMonth, '3000000');
  assert.equal(customRoll.state.dailySalary, '100000');
  assert.equal(customRoll.state.auxilioTransporte, String(AUXILIO_TRANSPORTE_2027));

  // Same-year savedAt (2027-01-01) with intentional 2026 startDate does NOT roll over
  const intentional2026 = {
    ...saved,
    savedAt: '2027-01-01',
  };
  const noRoll = reconcileStoredStateForDate(intentional2026, jan1_2027);
  assert.equal(noRoll.rolledOverFromYear, null);
  assert.strictEqual(noRoll.state, intentional2026);
  assert.equal(noRoll.state.startDate, '2026-12-16');

  // Shared URL deserialized 2026 state remains completely untouched
  const urlQuery = serializeStateToParams({
    periodType: 'quincenal',
    contractType: 'tiempo_completo',
    salaryMonth: String(SMMLV_2026),
    auxilioTransporte: String(AUXILIO_TRANSPORTE_2026),
    startDate: '2026-12-16',
    activePreset: 'morning',
    skipRestDays: true,
    skipSaturdays: false,
    flexibleSchedule: false,
    mandatoryRestDayOfWeek: 0,
    compensatorio: '0',
    compensatorioMode: 'habitual',
    days: baseDays2026,
  });
  const fromUrl = deserializeStateFromParams(`?${urlQuery}`);
  assert.equal(fromUrl.startDate, '2026-12-16');
  assert.equal(fromUrl.salaryMonth, String(SMMLV_2026));
  assert.equal(fromUrl.auxilioTransporte, String(AUXILIO_TRANSPORTE_2026));
});
