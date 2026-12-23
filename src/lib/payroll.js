export const SMMLV_2026 = 1750905;
export const AUXILIO_TRANSPORTE_2026 = 249095;

export const HOUR_CATEGORY_LABELS = {
  recargo_nocturno: 'Recargo nocturno',
  extra_diurna: 'Hora extra diurna',
  extra_nocturna: 'Hora extra nocturna',
  dominical_diurna: 'Dominical / festivo diurno',
  extra_dominical_diurna: 'Extra dominical / festivo diurno',
  dominical_nocturna: 'Dominical / festivo nocturno',
  extra_dominical_nocturna: 'Extra dominical / festivo nocturno',
};

const festivosPorAnio = new Map();

export function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function moveToNextMonday(date) {
  const offset = (8 - date.getDay()) % 7;
  return addDays(date, offset);
}

export function convertInputDate(dateStr) {
  const year = Number(dateStr.slice(0, 4));
  const month = Number(dateStr.slice(5, 7)) - 1;
  const day = Number(dateStr.slice(8, 10));
  return new Date(year, month, day);
}

export function convertDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getInitialQuincenaDate(today = new Date()) {
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = today.getDate() < 16 ? '01' : '16';
  return `${year}-${month}-${day}`;
}

// Algoritmo gregoriano (Meeus/Jones/Butcher) para el Domingo de Pascua
export function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 100 % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

// Calcula los 18 festivos oficiales de Colombia con nombre (Ley 51 de 1983 - Ley Emiliani)
export function getColombianHolidaysMap(year) {
  if (festivosPorAnio.has(year)) {
    return festivosPorAnio.get(year);
  }

  const easter = getEasterSunday(year);
  const entries = [
    // Festivos fijos
    [new Date(year, 0, 1), 'Año Nuevo'],
    [new Date(year, 4, 1), 'Día del Trabajo'],
    [new Date(year, 6, 20), 'Día de la Independencia'],
    [new Date(year, 7, 7), 'Batalla de Boyacá'],
    [new Date(year, 11, 8), 'Inmaculada Concepción'],
    [new Date(year, 11, 25), 'Navidad'],

    // Festivos trasladables al lunes siguiente (Ley Emiliani)
    [moveToNextMonday(new Date(year, 0, 6)), 'Día de los Reyes Magos'],
    [moveToNextMonday(new Date(year, 2, 19)), 'Día de San José'],
    [moveToNextMonday(new Date(year, 5, 29)), 'San Pedro y San Pablo'],
    [moveToNextMonday(new Date(year, 7, 15)), 'Asunción de la Virgen'],
    [moveToNextMonday(new Date(year, 9, 12)), 'Día de la Raza'],
    [moveToNextMonday(new Date(year, 10, 1)), 'Todos los Santos'],
    [moveToNextMonday(new Date(year, 10, 11)), 'Independencia de Cartagena'],

    // Festivos relativos a la Pascua
    [addDays(easter, -3), 'Jueves Santo'],
    [addDays(easter, -2), 'Viernes Santo'],
    [addDays(easter, 43), 'Ascensión del Señor'],
    [addDays(easter, 64), 'Corpus Christi'],
    [addDays(easter, 71), 'Sagrado Corazón de Jesús'],
  ];

  const holidayMap = new Map(entries.map(([d, name]) => [convertDate(d), name]));
  festivosPorAnio.set(year, holidayMap);
  return holidayMap;
}

export function getColombianHolidays(year) {
  return new Set(getColombianHolidaysMap(year).keys());
}

export function getHolidayName(date) {
  return getColombianHolidaysMap(date.getFullYear()).get(convertDate(date)) || null;
}

export function esDomingo(date) {
  if (date.getDay() === 0) {
    return true;
  }
  return getColombianHolidaysMap(date.getFullYear()).has(convertDate(date));
}

// Divisor mensual según reducción gradual de jornada (Ley 2101 de 2021)
export function getHorasMensuales(date) {
  const dateStr = convertDate(date);
  if (dateStr >= '2026-07-15') return 210; // 42 horas/semana
  if (dateStr >= '2025-07-15') return 220; // 44 horas/semana
  if (dateStr >= '2024-07-15') return 230; // 46 horas/semana
  if (dateStr >= '2023-07-15') return 235; // 47 horas/semana
  return 240;                              // 48 horas/semana
}

export const SLOT_MINUTES = 30;
export const SLOT_HOURS = 0.5;
export const HALF_HOUR_OPTIONS = Array.from({ length: 48 }, (_, i) => i * 0.5);
export const LUNCH_OPTIONS = [0, 0.5, 1, 1.5, 2];

export function roundToHalf(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 2) / 2;
}

export function normalizeHalfHour(value, fallback = 6) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const rounded = Math.round(num * 2) / 2;
  return ((rounded % 24) + 24) % 24;
}

export function formatHalfHour(hourValue) {
  const normalized = normalizeHalfHour(hourValue, 0);
  const hours = Math.floor(normalized);
  const minutes = Math.round((normalized - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatHours(hours) {
  const rounded = roundToHalf(hours);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function getElapsedHours(startHour, endHour) {
  const s = normalizeHalfHour(startHour, 0);
  const e = normalizeHalfHour(endHour, 0);
  if (s === e) return 0;
  return e > s ? roundToHalf(e - s) : roundToHalf(24 - s + e);
}

export function crossesMidnight(startHour, endHour) {
  const s = normalizeHalfHour(startHour, 0);
  const e = normalizeHalfHour(endHour, 0);
  return s !== e && e < s;
}

export function getNetWorkedHours(day) {
  if (!day || day.worked === false) return 0;
  const hasEndHour = day.endHour !== undefined && day.endHour !== null && day.endHour !== '';
  if (!hasEndHour) {
    return Math.max(0, roundToHalf(Number(day.numHours) || 0));
  }
  const elapsed = getElapsedHours(day.startHour, day.endHour);
  if (elapsed <= 0) return 0;
  const lunch = Math.max(0, roundToHalf(Number(day.lunchHours) || 0));
  return Math.max(0, roundToHalf(elapsed - Math.min(lunch, elapsed)));
}

// Jornada diaria ordinaria base según Ley 2101 de 2021 y distribución semanal (CST Art. 161)
// En semana de 6 días (L–S): 8 h hasta 14 jul 2026, 7 h desde 15 jul 2026 (6 × 7 = 42 h/sem).
// En semana de 5 días (L–V): 8 h/día (5 × 8 = 40 h/sem, dentro del tope legal de 42 h/sem).
export function getHorasOrdinariasDia(date, workWeekDays = 6) {
  if (workWeekDays === 5) return 8;
  return convertDate(date) >= '2026-07-15' ? 7 : 8;
}

export function getNightStartHour(date) {
  return convertDate(date) >= '2025-12-25' ? 19 : 21;
}

// Jornada nocturna según CST Art. 160 / Ley 2466 de 2025
export function esHoraNocturna(date) {
  const hour = date.getHours();
  const inicioNoche = getNightStartHour(date);
  return hour >= inicioNoche || hour < 6;
}

export function getRecargoDominical(date) {
  const dateStr = convertDate(date);
  if (dateStr >= '2027-07-01') return 1.0;
  if (dateStr >= '2026-07-01') return 0.9;
  if (dateStr >= '2025-07-01') return 0.8;
  return 0.75;
}

// Factores de recargo según CST / Ley 2466 de 2025
export function getCostHours(date) {
  const recargoDominical = getRecargoDominical(date);

  return {
    ordinaria: 1,
    extra_diurna: 1.25,
    recargo_nocturno: 0.35,
    extra_nocturna: 1.75,
    dominical_diurna: +(1 + recargoDominical).toFixed(2),
    extra_dominical_diurna: +(1 + recargoDominical + 0.25).toFixed(2),
    dominical_nocturna: +(1 + recargoDominical + 0.35).toFixed(2),
    extra_dominical_nocturna: +(1 + recargoDominical + 0.75).toFixed(2),
  };
}

// En nómina colombiana el mes comercial es de 30 días (15 días por quincena completa)
export function getDiasQuincena(startDateObj) {
  const day = startDateObj.getDate();
  if (day <= 15) {
    return 15 - day + 1;
  }
  return Math.max(1, 30 - day + 1);
}

export function buildQuincenaDates(startDateStr) {
  if (!startDateStr) return [];
  const parsedStart = convertInputDate(startDateStr);
  const year = parsedStart.getFullYear();
  const month = parsedStart.getMonth();
  const day = parsedStart.getDate();
  const dates = [];

  if (day <= 15) {
    for (let i = 0; i < 16; i++) {
      const candidate = new Date(year, month, day + i);
      if (candidate.getDate() <= 15 && candidate.getMonth() === month) {
        dates.push(candidate);
      }
    }
  } else {
    for (let i = 0; i < 16; i++) {
      const candidate = new Date(year, month, day + i);
      if (candidate.getMonth() === month) {
        dates.push(candidate);
      }
    }
  }

  return dates;
}

export function buildInitialDays(
  startDateStr,
  {
    skipSundaysAndHolidays = true,
    skipSaturdays = false,
    startHour = 6,
    endHour = null,
    lunchHours = 0,
    numHours = null,
  } = {}
) {
  const workWeekDays = skipSaturdays ? 5 : 6;
  const safeStart = normalizeHalfHour(startHour, 6);
  const safeLunch = Math.max(0, roundToHalf(lunchHours));

  return buildQuincenaDates(startDateStr).map((dateObj) => {
    const dateStr = convertDate(dateObj);
    const holidayName = getHolidayName(dateObj);
    const dayOfWeek = dateObj.getDay();
    const isSunday = dayOfWeek === 0;
    const isSaturday = dayOfWeek === 6;
    const isRestDay = isSunday || Boolean(holidayName);
    const shouldRest =
      (skipSundaysAndHolidays && isRestDay) || (skipSaturdays && isSaturday);

    const defaultWorkedHours =
      numHours !== null ? Math.max(0, roundToHalf(numHours)) : getHorasOrdinariasDia(dateObj, workWeekDays);

    const resolvedEndHour =
      endHour !== null && endHour !== undefined
        ? normalizeHalfHour(endHour, safeStart)
        : normalizeHalfHour(safeStart + defaultWorkedHours + safeLunch, safeStart);

    const worked = !shouldRest && (numHours === null || defaultWorkedHours > 0);
    const dayObj = {
      date: dateStr,
      dayOfWeek,
      isSunday,
      isSaturday,
      holidayName,
      isRestDay,
      worked,
      startHour: safeStart,
      endHour: resolvedEndHour,
      lunchHours: safeLunch,
    };

    return {
      ...dayObj,
      numHours: getNetWorkedHours(dayObj),
    };
  });
}

export function listHours(startHourDate, numHours) {
  const hoursMap = {};
  const year = startHourDate.getFullYear();
  const month = startHourDate.getMonth();
  const day = startHourDate.getDate();
  const hour = startHourDate.getHours();
  const minute = startHourDate.getMinutes();

  for (let i = 0; i < numHours; i++) {
    hoursMap[i] = new Date(year, month, day, hour + i, minute);
  }
  return hoursMap;
}

export function classifyHour(hourDatelist, { workWeekDays = 6 } = {}) {
  const listTipoHora = {};
  for (const [key, value] of Object.entries(hourDatelist)) {
    const domingo = esDomingo(value);
    const horaNoche = esHoraNocturna(value);
    const horasOrdinariasDia = getHorasOrdinariasDia(value, workWeekDays);

    let horaTipo;
    if (Number(key) < horasOrdinariasDia) {
      if (!horaNoche && !domingo) horaTipo = 'ordinaria';
      else if (horaNoche && !domingo) horaTipo = 'recargo_nocturno';
      else if (!horaNoche && domingo) horaTipo = 'dominical_diurna';
      else horaTipo = 'dominical_nocturna';
    } else {
      if (!horaNoche && !domingo) horaTipo = 'extra_diurna';
      else if (horaNoche && !domingo) horaTipo = 'extra_nocturna';
      else if (!horaNoche && domingo) horaTipo = 'extra_dominical_diurna';
      else horaTipo = 'extra_dominical_nocturna';
    }
    listTipoHora[key] = horaTipo;
  }
  return listTipoHora;
}

// Genera bloques trabajados de 30 minutos omitiendo la pausa no remunerada (CST Art. 167)
// en el punto medio del turno para preservar con exactitud los cruces nocturnos (19:00) y de medianoche.
export function listWorkedSlots(dateObj, startHour, elapsedHours, lunchHours = 0) {
  const elapsedSlots = Math.max(0, Math.round(elapsedHours * 2));
  const lunchSlots = Math.min(elapsedSlots, Math.max(0, Math.round(lunchHours * 2)));
  if (elapsedSlots - lunchSlots <= 0) return [];

  const lunchStartSlot = lunchSlots > 0 ? Math.floor((elapsedSlots - lunchSlots) / 2) : -1;
  const lunchEndSlot = lunchSlots > 0 ? lunchStartSlot + lunchSlots : -1;

  const year = dateObj.getFullYear();
  const month = dateObj.getMonth();
  const day = dateObj.getDate();
  const startTotalMinutes = Math.round(normalizeHalfHour(startHour, 0) * 60);

  const slots = [];
  for (let i = 0; i < elapsedSlots; i++) {
    if (i >= lunchStartSlot && i < lunchEndSlot) continue;
    const totalMinutes = startTotalMinutes + i * SLOT_MINUTES;
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;
    slots.push(new Date(year, month, day, hour, minute));
  }
  return slots;
}

export function classifySlots(slotDates, { workWeekDays = 6 } = {}) {
  return slotDates.map((slotDate, index) => {
    const domingo = esDomingo(slotDate);
    const horaNoche = esHoraNocturna(slotDate);
    const ordinarySlots = Math.round(getHorasOrdinariasDia(slotDate, workWeekDays) * 2);

    if (index < ordinarySlots) {
      if (!horaNoche && !domingo) return 'ordinaria';
      if (horaNoche && !domingo) return 'recargo_nocturno';
      if (!horaNoche && domingo) return 'dominical_diurna';
      return 'dominical_nocturna';
    }

    if (!horaNoche && !domingo) return 'extra_diurna';
    if (horaNoche && !domingo) return 'extra_nocturna';
    if (!horaNoche && domingo) return 'extra_dominical_diurna';
    return 'extra_dominical_nocturna';
  });
}

export function calculatePayroll({
  salaryMonth,
  auxilioTransporteMonth,
  days,
  compensatorio = 0,
  workWeekDays = 6,
}) {
  const safeSalary = Number.isFinite(salaryMonth) && salaryMonth > 0 ? salaryMonth : 0;
  const safeAuxilio = Number.isFinite(auxilioTransporteMonth) && auxilioTransporteMonth > 0 ? auxilioTransporteMonth : 0;
  const safeCompensatorio = Number.isFinite(compensatorio) ? compensatorio : 0;
  const safeWorkWeekDays = workWeekDays === 5 ? 5 : 6;

  const sumTotalTipoHora = {
    ordinaria: 0,
    extra_diurna: 0,
    recargo_nocturno: 0,
    extra_nocturna: 0,
    dominical_diurna: 0,
    extra_dominical_diurna: 0,
    dominical_nocturna: 0,
    extra_dominical_nocturna: 0,
  };

  const pagoPorTipoHora = {
    recargo_nocturno: 0,
    extra_diurna: 0,
    extra_nocturna: 0,
    dominical_diurna: 0,
    extra_dominical_diurna: 0,
    dominical_nocturna: 0,
    extra_dominical_nocturna: 0,
  };

  let pagoHoras = 0;

  for (const item of days) {
    if (item.worked === false) continue;

    const startHour = normalizeHalfHour(item.startHour, 6);
    const hasEndHour = item.endHour !== undefined && item.endHour !== null && item.endHour !== '';
    const lunchHours = Math.max(0, roundToHalf(Number(item.lunchHours) || 0));

    let elapsedHours;
    if (hasEndHour) {
      elapsedHours = getElapsedHours(startHour, item.endHour);
    } else {
      const parsedNumHours = Number(item.numHours);
      const workedHours = Number.isNaN(parsedNumHours) ? 0 : Math.max(0, roundToHalf(parsedNumHours));
      elapsedHours = workedHours > 0 ? roundToHalf(workedHours + lunchHours) : 0;
    }

    if (elapsedHours <= 0) continue;

    const parsedDate = convertInputDate(item.date);
    const workedSlots = listWorkedSlots(parsedDate, startHour, elapsedHours, lunchHours);
    if (workedSlots.length === 0) continue;

    const classified = classifySlots(workedSlots, { workWeekDays: safeWorkWeekDays });

    for (let i = 0; i < classified.length; i++) {
      const tipo = classified[i];
      sumTotalTipoHora[tipo] += SLOT_HOURS;
      if (tipo !== 'ordinaria') {
        const slotDate = workedSlots[i];
        const factor = getCostHours(slotDate)[tipo];
        const hourRate = safeSalary / getHorasMensuales(slotDate);
        const amount = hourRate * factor * SLOT_HOURS;
        pagoPorTipoHora[tipo] += amount;
        pagoHoras += amount;
      }
    }
  }

  const totalHorasDominicales = sumTotalTipoHora.dominical_diurna + sumTotalTipoHora.dominical_nocturna;

  let compensatorioError = null;
  if (safeCompensatorio < 0) {
    compensatorioError = 'El número de horas con compensatorio no puede ser negativo.';
  } else if (safeCompensatorio > totalHorasDominicales) {
    compensatorioError = `El número de horas con compensatorio (${formatHours(safeCompensatorio)}) no debe ser mayor al número de horas dominicales/festivas (${formatHours(totalHorasDominicales)}).`;
  }

  const referenceDate = days.length > 0 ? convertInputDate(days[0].date) : new Date();
  const diasQuincena = days.length > 0 ? getDiasQuincena(referenceDate) : 0;
  const horasMensuales = getHorasMensuales(referenceDate);
  const ordinaryHoursPerDay = getHorasOrdinariasDia(referenceDate, safeWorkWeekDays);
  const salaryDay = safeSalary / 30;
  const salaryHour = safeSalary / horasMensuales;
  const auxilioTransporteDia = safeAuxilio / 30;

  const pagoDias = salaryDay * diasQuincena;
  const pagoDiasTransporte = auxilioTransporteDia * diasQuincena;

  const appliedCompensatorio = compensatorioError ? 0 : safeCompensatorio;
  const valorHorasCompensatorio = appliedCompensatorio * salaryHour;
  const baseSalarial = pagoHoras + pagoDias - valorHorasCompensatorio;
  const totalDevengado = baseSalarial + pagoDiasTransporte;
  const salud = baseSalarial * 0.04;
  const pension = baseSalarial * 0.04;
  const totalDeducciones = salud + pension;
  const salarioTotal = baseSalarial - totalDeducciones + pagoDiasTransporte;

  return {
    sumTotalTipoHora,
    pagoPorTipoHora,
    pagoHoras,
    totalHorasDominicales,
    diasQuincena,
    horasMensuales,
    ordinaryHoursPerDay,
    workWeekDays: safeWorkWeekDays,
    salaryHour,
    pagoDias,
    pagoDiasTransporte,
    compensatorio: appliedCompensatorio,
    valorHorasCompensatorio,
    baseSalarial,
    totalDevengado,
    salud,
    pension,
    totalDeducciones,
    salarioTotal,
    exceedsTwoSmmlv: safeAuxilio > 0 && safeSalary > 2 * SMMLV_2026,
    compensatorioError,
    recargoDominicalPercent: Math.round(getRecargoDominical(referenceDate) * 100),
    nightStartHour: getNightStartHour(referenceDate),
  };
}

export function formatCOP(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Math.round(Number.isFinite(amount) ? amount : 0));
}

export function buildPlainTextSummary(payroll, startDate, endDate) {
  const lines = [
    `Desprendible estimado (${startDate} a ${endDate})`,
    `Divisor: ${payroll.horasMensuales} h/mes · Valor hora: ${formatCOP(payroll.salaryHour)}`,
    '',
    'DEVENGADO:',
    `- Salario básico (${payroll.diasQuincena} días): ${formatCOP(payroll.pagoDias)}`,
  ];

  for (const [key, label] of Object.entries(HOUR_CATEGORY_LABELS)) {
    const count = payroll.sumTotalTipoHora[key];
    if (count > 0) {
      lines.push(`- ${label} (${formatHours(count)} h): ${formatCOP(payroll.pagoPorTipoHora[key])}`);
    }
  }

  if (payroll.compensatorio > 0) {
    lines.push(`- Ajuste compensatorio (-${formatHours(payroll.compensatorio)} h): -${formatCOP(payroll.valorHorasCompensatorio)}`);
  }

  if (payroll.pagoDiasTransporte > 0) {
    lines.push(`- Auxilio de transporte (${payroll.diasQuincena} días): ${formatCOP(payroll.pagoDiasTransporte)}`);
  }

  lines.push(`Total devengado: ${formatCOP(payroll.totalDevengado)}`);
  lines.push('');
  lines.push('DEDUCCIONES:');
  lines.push(`- Salud (4%): -${formatCOP(payroll.salud)}`);
  lines.push(`- Pensión (4%): -${formatCOP(payroll.pension)}`);
  lines.push(`Total deducciones: -${formatCOP(payroll.totalDeducciones)}`);
  lines.push('');
  lines.push(`NETO A PAGAR ESTIMADO: ${formatCOP(payroll.salarioTotal)}`);

  return lines.join('\n');
}
