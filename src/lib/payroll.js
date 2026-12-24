export const LEGAL_VALUES_BY_YEAR = {
  2015: { smmlv: 644350, auxilioTransporte: 74000 },
  2016: { smmlv: 689455, auxilioTransporte: 77700 },
  2017: { smmlv: 737717, auxilioTransporte: 83140 },
  2018: { smmlv: 781242, auxilioTransporte: 88211 },
  2019: { smmlv: 828116, auxilioTransporte: 97032 },
  2020: { smmlv: 877803, auxilioTransporte: 102854 },
  2021: { smmlv: 908526, auxilioTransporte: 106454 },
  2022: { smmlv: 1000000, auxilioTransporte: 117172 },
  2023: { smmlv: 1160000, auxilioTransporte: 140606 },
  2024: { smmlv: 1300000, auxilioTransporte: 162000 },
  2025: { smmlv: 1423500, auxilioTransporte: 200000 },
  2026: { smmlv: 1750905, auxilioTransporte: 249095 },
  2027: { smmlv: 1927746, auxilioTransporte: 294254 },
};

export const SMMLV_2026 = LEGAL_VALUES_BY_YEAR[2026].smmlv;
export const AUXILIO_TRANSPORTE_2026 = LEGAL_VALUES_BY_YEAR[2026].auxilioTransporte;
export const SMMLV_2027 = LEGAL_VALUES_BY_YEAR[2027].smmlv;
export const AUXILIO_TRANSPORTE_2027 = LEGAL_VALUES_BY_YEAR[2027].auxilioTransporte;

export function getLegalValuesForDate(date = new Date()) {
  const year = date instanceof Date ? date.getFullYear() : Number(date);
  const years = Object.keys(LEGAL_VALUES_BY_YEAR).map(Number).sort((a, b) => a - b);
  const safeYear = Number.isFinite(year) ? year : years[years.length - 1];
  const clampedYear = Math.min(Math.max(safeYear, years[0]), years[years.length - 1]);
  return {
    year: clampedYear,
    requestedYear: safeYear,
    isClamped: safeYear !== clampedYear,
    ...LEGAL_VALUES_BY_YEAR[clampedYear],
  };
}

export const HOUR_CATEGORY_LABELS = {
  recargo_nocturno: 'Recargo nocturno',
  extra_diurna: 'Hora extra diurna',
  extra_nocturna: 'Hora extra nocturna',
  dominical_diurna: 'Dominical / festivo diurno',
  extra_dominical_diurna: 'Extra dominical / festivo diurno',
  dominical_nocturna: 'Dominical / festivo nocturno',
  extra_dominical_nocturna: 'Extra dominical / festivo nocturno',
};

export const PERIOD_TYPES = ['semanal', 'decadal', 'quincenal', 'mensual'];

export const PERIOD_META = {
  semanal: {
    key: 'semanal',
    label: 'Semanal',
    ofNoun: 'de la semana',
    inThisNoun: 'en esta semana',
    allNoun: 'toda la semana',
    choosePrompt: 'Ingresa tu salario mensual y elige la semana a liquidar.',
    startDateLabel: 'Fecha de inicio de la semana',
    prevLabel: 'Semana anterior',
    nextLabel: 'Semana siguiente',
    basicLabel: 'Salario básico semanal',
    provisionScope: 'semana',
    defaultCommercialDays: 7,
  },
  decadal: {
    key: 'decadal',
    label: '10 días',
    ofNoun: 'del periodo (10 días)',
    inThisNoun: 'en este periodo',
    allNoun: 'todo el periodo',
    choosePrompt: 'Ingresa tu salario mensual y elige el periodo de 10 días a liquidar.',
    startDateLabel: 'Fecha de inicio del periodo',
    prevLabel: 'Periodo anterior',
    nextLabel: 'Periodo siguiente',
    basicLabel: 'Salario básico (10 días)',
    provisionScope: '10 días',
    defaultCommercialDays: 10,
  },
  quincenal: {
    key: 'quincenal',
    label: 'Quincenal',
    ofNoun: 'de la quincena',
    inThisNoun: 'en esta quincena',
    allNoun: 'toda la quincena',
    choosePrompt: 'Ingresa tu salario mensual y elige la quincena a liquidar.',
    startDateLabel: 'Fecha de inicio de la quincena',
    prevLabel: 'Quincena anterior',
    nextLabel: 'Quincena siguiente',
    basicLabel: 'Salario básico quincenal',
    provisionScope: 'quincena',
    defaultCommercialDays: 15,
  },
  mensual: {
    key: 'mensual',
    label: 'Mensual',
    ofNoun: 'del mes',
    inThisNoun: 'en este mes',
    allNoun: 'todo el mes',
    choosePrompt: 'Ingresa tu salario mensual y elige el mes a liquidar.',
    startDateLabel: 'Fecha de inicio del mes',
    prevLabel: 'Mes anterior',
    nextLabel: 'Mes siguiente',
    basicLabel: 'Salario básico mensual',
    provisionScope: 'mes',
    defaultCommercialDays: 30,
  },
};

export function normalizePeriodType(periodType) {
  return Object.prototype.hasOwnProperty.call(PERIOD_META, periodType)
    ? periodType
    : 'quincenal';
}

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

export function getIsoWeekKey(date) {
  const dayFromMonday = (date.getDay() + 6) % 7;
  return convertDate(addDays(date, -dayFromMonday));
}

function resolveSafeDate(dateOrStr) {
  if (dateOrStr instanceof Date && !Number.isNaN(dateOrStr.getTime())) {
    return new Date(dateOrStr.getFullYear(), dateOrStr.getMonth(), dateOrStr.getDate());
  }
  if (typeof dateOrStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateOrStr)) {
    const parsed = convertInputDate(dateOrStr);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function snapDateToPeriodStart(dateOrStr, periodType = 'quincenal') {
  const d = resolveSafeDate(dateOrStr);
  const safePeriod = normalizePeriodType(periodType);
  if (safePeriod === 'semanal') {
    return getIsoWeekKey(d);
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const dayNum = d.getDate();
  if (safePeriod === 'mensual') {
    return `${year}-${month}-01`;
  }
  if (safePeriod === 'decadal') {
    const cut = dayNum <= 10 ? '01' : dayNum <= 20 ? '11' : '21';
    return `${year}-${month}-${cut}`;
  }
  const cut = dayNum < 16 ? '01' : '16';
  return `${year}-${month}-${cut}`;
}

export function getInitialPeriodDate(today = new Date(), periodType = 'quincenal') {
  return snapDateToPeriodStart(today, periodType);
}

export function getInitialQuincenaDate(today = new Date()) {
  return getInitialPeriodDate(today, 'quincenal');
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
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

// Calcula los festivos oficiales de Colombia con nombre:
// 18 festivos hasta 2025 (Ley 51 de 1983 - Ley Emiliani) y 19 festivos desde 2026
// con la incorporación del Día de la Virgen de Chiquinquirá (Ley 2578 de 2026, Art. 6).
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
    ...(year >= 2026
      ? [[moveToNextMonday(new Date(year, 6, 9)), 'Virgen de Chiquinquirá']]
      : []),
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

export function normalizeRestDayOfWeek(dayOfWeek = 0) {
  const num = Number(dayOfWeek);
  return Number.isInteger(num) && num >= 0 && num <= 6 ? num : 0;
}

// Día de descanso obligatorio (CST Art. 179 Par. 1 / Ley 2466 de 2025 Art. 14):
// Domingo por defecto (0), o cualquier día pactado por escrito (1–6) más festivos nacionales.
export function esDiaDescansoObligatorio(date, mandatoryRestDayOfWeek = 0) {
  const safeRestDay = normalizeRestDayOfWeek(mandatoryRestDayOfWeek);
  if (date.getDay() === safeRestDay) {
    return true;
  }
  return getColombianHolidaysMap(date.getFullYear()).has(convertDate(date));
}

export function esDomingo(date) {
  return esDiaDescansoObligatorio(date, 0);
}

// Jornada máxima semanal según reducción gradual (Ley 2101 de 2021)
export function getHorasSemanales(date) {
  const dateStr = convertDate(date);
  if (dateStr >= '2026-07-15') return 42;
  if (dateStr >= '2025-07-15') return 44;
  if (dateStr >= '2024-07-15') return 46;
  if (dateStr >= '2023-07-15') return 47;
  return 48;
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
// En semana de 5 días (L–V): 8 h/día estándar (5 × 8 = 40 h/sem) o hasta 9 h/día con jornada flexible (máx. 42 h/sem).
export function getHorasOrdinariasDia(date, workWeekDays = 6, flexibleSchedule = false) {
  if (workWeekDays === 5) {
    return flexibleSchedule ? 9 : 8;
  }
  return convertDate(date) >= '2026-07-15' ? 7 : 8;
}

// Inicio de jornada nocturna: 22:00 (Ley 789/2002) → 21:00 (Ley 1846/2017) → 19:00 (Ley 2466/2025)
export function getNightStartHour(date) {
  const dateStr = convertDate(date);
  if (dateStr >= '2025-12-25') return 19;
  if (dateStr >= '2017-07-18') return 21;
  return 22;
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

// Fondo de Solidaridad Pensional (Ley 100 de 1993 Art. 27 / Ley 797 de 2003 Art. 8)
export function getFspRate(monthlyIbc, smmlv) {
  if (!Number.isFinite(monthlyIbc) || !Number.isFinite(smmlv) || smmlv <= 0) return 0;
  const ratio = monthlyIbc / smmlv;
  if (ratio < 4) return 0;
  if (ratio < 16) return 0.01;
  if (ratio < 17) return 0.012;
  if (ratio < 18) return 0.014;
  if (ratio < 19) return 0.016;
  if (ratio < 20) return 0.018;
  return 0.02;
}

// Ley de Rescate Económico (reforma tributaria 2026, Arts. 23 y 25 · vigencia prevista 1 ene 2027)
export function is2027HealthReformActive(date = new Date()) {
  const dateObj = date instanceof Date ? date : convertInputDate(String(date));
  return convertDate(dateObj) >= '2027-01-01';
}

// Cotización a salud del empleado dependiente (Art. 204 Ley 100/1993):
// 4% fijo hasta 2026; desde 2027 tarifa progresiva (4% a 6,5%) sobre todo el IBC según SMMLV.
export function getEmployeeHealthRate(monthlyIbc, smmlv, date = new Date()) {
  if (!is2027HealthReformActive(date)) return 0.04;
  if (!Number.isFinite(monthlyIbc) || !Number.isFinite(smmlv) || smmlv <= 0) return 0.04;
  const ratio = monthlyIbc / smmlv;
  const eps = 1e-9;
  if (ratio <= 3 + eps) return 0.04;
  if (ratio <= 4 + eps) return 0.045;
  if (ratio <= 10 + eps) return 0.055;
  if (ratio <= 20 + eps) return 0.06;
  return 0.065;
}

// En nómina colombiana el mes comercial es de 30 días (7 semanal, 10 decadal, 15 quincenal, 30 mensual)
export function getDiasPeriodo(startDateObj, periodType = 'quincenal') {
  const safePeriod = normalizePeriodType(periodType);
  const day = startDateObj.getDate();

  if (safePeriod === 'semanal') {
    return 7;
  }

  if (safePeriod === 'mensual') {
    return Math.max(1, 30 - day + 1);
  }

  if (safePeriod === 'decadal') {
    if (day <= 10) return 10 - day + 1;
    if (day <= 20) return 20 - day + 1;
    return Math.max(1, 30 - day + 1);
  }

  if (day <= 15) {
    return 15 - day + 1;
  }
  return Math.max(1, 30 - day + 1);
}

export function getDiasQuincena(startDateObj) {
  return getDiasPeriodo(startDateObj, 'quincenal');
}

export function buildPeriodDates(startDateStr, periodType = 'quincenal') {
  if (!startDateStr) return [];
  const safePeriod = normalizePeriodType(periodType);
  const parsedStart = convertInputDate(startDateStr);
  const year = parsedStart.getFullYear();
  const month = parsedStart.getMonth();
  const day = parsedStart.getDate();
  const dates = [];

  if (safePeriod === 'semanal') {
    for (let i = 0; i < 7; i++) {
      dates.push(new Date(year, month, day + i));
    }
    return dates;
  }

  if (safePeriod === 'mensual') {
    for (let i = 0; i < 31; i++) {
      const candidate = new Date(year, month, day + i);
      if (candidate.getMonth() === month) {
        dates.push(candidate);
      }
    }
    return dates;
  }

  if (safePeriod === 'decadal') {
    const upperBound = day <= 10 ? 10 : day <= 20 ? 20 : 31;
    for (let i = 0; i < 12; i++) {
      const candidate = new Date(year, month, day + i);
      if (candidate.getMonth() === month && candidate.getDate() <= upperBound) {
        dates.push(candidate);
      }
    }
    return dates;
  }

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

export function buildQuincenaDates(startDateStr) {
  return buildPeriodDates(startDateStr, 'quincenal');
}

export function buildInitialDays(
  startDateStr,
  {
    periodType = 'quincenal',
    skipSundaysAndHolidays = true,
    skipSaturdays = false,
    mandatoryRestDayOfWeek = 0,
    startHour = 6,
    endHour = null,
    lunchHours = 0,
    numHours = null,
  } = {}
) {
  const safeRestDay = normalizeRestDayOfWeek(mandatoryRestDayOfWeek);
  const workWeekDays = skipSaturdays ? 5 : 6;
  const safeStart = normalizeHalfHour(startHour, 6);
  const safeLunch = Math.max(0, roundToHalf(lunchHours));

  return buildPeriodDates(startDateStr, periodType).map((dateObj) => {
    const dateStr = convertDate(dateObj);
    const holidayName = getHolidayName(dateObj);
    const dayOfWeek = dateObj.getDay();
    const isSunday = dayOfWeek === 0;
    const isSaturday = dayOfWeek === 6;
    const isMandatoryRestDay = dayOfWeek === safeRestDay;
    const isRestDay = isMandatoryRestDay || Boolean(holidayName);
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
      isMandatoryRestDay,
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

export function classifySlots(
  slotDates,
  {
    workWeekDays = 6,
    flexibleSchedule = false,
    forceAllOvertime = false,
    remainingWeeklyOrdinarySlots = Infinity,
    mandatoryRestDayOfWeek = 0,
  } = {}
) {
  const safeRestDay = normalizeRestDayOfWeek(mandatoryRestDayOfWeek);
  let remainingWeekly = remainingWeeklyOrdinarySlots;

  return slotDates.map((slotDate, index) => {
    const domingo = esDiaDescansoObligatorio(slotDate, safeRestDay);
    const horaNoche = esHoraNocturna(slotDate);
    const ordinarySlots = forceAllOvertime
      ? 0
      : Math.round(getHorasOrdinariasDia(slotDate, workWeekDays, flexibleSchedule) * 2);

    const withinDailyLimit = index < ordinarySlots;
    const withinWeeklyLimit = domingo || remainingWeekly > 0;
    const isOrdinary = withinDailyLimit && withinWeeklyLimit;

    if (isOrdinary) {
      if (!domingo && Number.isFinite(remainingWeekly)) {
        remainingWeekly -= 1;
      }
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

function isOvertimeType(tipo) {
  return (
    tipo === 'extra_diurna' ||
    tipo === 'extra_nocturna' ||
    tipo === 'extra_dominical_diurna' ||
    tipo === 'extra_dominical_nocturna'
  );
}

export function calculatePayroll({
  salaryMonth,
  auxilioTransporteMonth,
  days,
  periodType = 'quincenal',
  compensatorio = 0,
  compensatorioMode = 'habitual',
  workWeekDays = 6,
  flexibleSchedule = false,
  mandatoryRestDayOfWeek = 0,
  novedades = {},
}) {
  const safePeriodType = normalizePeriodType(periodType);
  const periodMeta = PERIOD_META[safePeriodType];
  const safeSalary = Number.isFinite(salaryMonth) && salaryMonth > 0 ? salaryMonth : 0;
  const safeAuxilio = Number.isFinite(auxilioTransporteMonth) && auxilioTransporteMonth > 0 ? auxilioTransporteMonth : 0;
  const safeCompensatorio = Number.isFinite(compensatorio) ? compensatorio : 0;
  const safeCompensatorioMode = compensatorioMode === 'ocasional' ? 'ocasional' : 'habitual';
  const safeWorkWeekDays = workWeekDays === 5 ? 5 : 6;
  const safeFlexible = safeWorkWeekDays === 5 && Boolean(flexibleSchedule);
  const safeRestDay = normalizeRestDayOfWeek(mandatoryRestDayOfWeek);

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
  let sundayBaseRateWeightedSum = 0;
  let sundayFullFactorWeightedSum = 0;
  let sundayHoursCount = 0;

  const weeklyOrdinarySlotsUsed = new Map();
  const weeklyOvertimeHours = new Map();
  const overtimeDailyExceeded = [];
  const dayBreakdowns = {};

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

    // En jornada pactada L–V (5 días), trabajar un sábado no festivo/descanso excede la jornada semanal ordinaria
    const isUnscheduledSaturday =
      safeWorkWeekDays === 5 &&
      parsedDate.getDay() === 6 &&
      !esDiaDescansoObligatorio(parsedDate, safeRestDay);

    const weekKey = getIsoWeekKey(parsedDate);
    const weeklyMaxSlots = getHorasSemanales(parsedDate) * 2;
    const usedThisWeek = weeklyOrdinarySlotsUsed.get(weekKey) || 0;
    const remainingWeeklyOrdinarySlots = safeFlexible
      ? Math.max(0, weeklyMaxSlots - usedThisWeek)
      : Infinity;

    const classified = classifySlots(workedSlots, {
      workWeekDays: safeWorkWeekDays,
      flexibleSchedule: safeFlexible,
      forceAllOvertime: isUnscheduledSaturday,
      remainingWeeklyOrdinarySlots,
      mandatoryRestDayOfWeek: safeRestDay,
    });

    let dayOvertimeHours = 0;
    let dayNonRestOrdinarySlots = 0;
    const dayHoursByType = {
      ordinaria: 0,
      recargo_nocturno: 0,
      extra_diurna: 0,
      extra_nocturna: 0,
      dominical_diurna: 0,
      extra_dominical_diurna: 0,
      dominical_nocturna: 0,
      extra_dominical_nocturna: 0,
    };
    let dayExtraPay = 0;

    for (let i = 0; i < classified.length; i++) {
      const tipo = classified[i];
      const slotDate = workedSlots[i];
      sumTotalTipoHora[tipo] += SLOT_HOURS;
      dayHoursByType[tipo] += SLOT_HOURS;

      if (tipo === 'ordinaria' || tipo === 'recargo_nocturno') {
        dayNonRestOrdinarySlots += 1;
      }

      if (isOvertimeType(tipo)) {
        dayOvertimeHours += SLOT_HOURS;
      }

      if (tipo !== 'ordinaria') {
        const factor = getCostHours(slotDate)[tipo];
        const hourRate = safeSalary / getHorasMensuales(slotDate);
        const amount = hourRate * factor * SLOT_HOURS;
        pagoPorTipoHora[tipo] += amount;
        pagoHoras += amount;
        dayExtraPay += amount;

        if (tipo === 'dominical_diurna' || tipo === 'dominical_nocturna') {
          sundayBaseRateWeightedSum += hourRate * SLOT_HOURS;
          sundayFullFactorWeightedSum += hourRate * (1 + getRecargoDominical(slotDate)) * SLOT_HOURS;
          sundayHoursCount += SLOT_HOURS;
        }
      }
    }

    dayBreakdowns[item.date] = {
      hoursByType: dayHoursByType,
      extraPay: dayExtraPay,
    };

    if (dayNonRestOrdinarySlots > 0) {
      weeklyOrdinarySlotsUsed.set(weekKey, usedThisWeek + dayNonRestOrdinarySlots);
    }

    if (dayOvertimeHours > 0) {
      weeklyOvertimeHours.set(weekKey, (weeklyOvertimeHours.get(weekKey) || 0) + dayOvertimeHours);
      if (dayOvertimeHours > 2) {
        overtimeDailyExceeded.push({ date: item.date, hours: roundToHalf(dayOvertimeHours) });
      }
    }
  }

  const overtimeWeeklyExceeded = [];
  for (const [weekStart, hours] of weeklyOvertimeHours.entries()) {
    if (hours > 12) {
      overtimeWeeklyExceeded.push({ weekStart, hours: roundToHalf(hours) });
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
  const legalValues = getLegalValuesForDate(referenceDate);
  const smmlv = legalValues.smmlv;
  const auxilioTransporteLegal = legalValues.auxilioTransporte;
  const diasPeriodo = days.length > 0 ? getDiasPeriodo(referenceDate, safePeriodType) : 0;
  const diasQuincena = diasPeriodo;
  const horasMensuales = getHorasMensuales(referenceDate);
  const horasSemanales = getHorasSemanales(referenceDate);
  const ordinaryHoursPerDay = getHorasOrdinariasDia(referenceDate, safeWorkWeekDays, safeFlexible);
  const salaryDay = safeSalary / 30;
  const salaryHour = safeSalary / horasMensuales;
  const auxilioTransporteDia = safeAuxilio / 30;

  // Novedades del periodo (ausencias no remuneradas, incapacidades EPS/ARL, vacaciones)
  const rawAusencia = Math.max(0, Math.floor(Number(novedades?.ausenciaNoRemunerada) || 0));
  const rawIncapEps = Math.max(0, Math.floor(Number(novedades?.incapacidadEps) || 0));
  const rawIncapArl = Math.max(0, Math.floor(Number(novedades?.incapacidadArl) || 0));
  const rawVacaciones = Math.max(0, Math.floor(Number(novedades?.vacaciones) || 0));
  const totalNovedadesRaw = rawAusencia + rawIncapEps + rawIncapArl + rawVacaciones;

  let novedadesError = null;
  if (totalNovedadesRaw > diasPeriodo) {
    novedadesError = `El total de días de novedades (${totalNovedadesRaw}) no puede superar los días comerciales ${periodMeta.ofNoun} (${diasPeriodo}).`;
  }

  const diasAusencia = novedadesError ? 0 : rawAusencia;
  const diasIncapEps = novedadesError ? 0 : rawIncapEps;
  const diasIncapArl = novedadesError ? 0 : rawIncapArl;
  const diasVacaciones = novedadesError ? 0 : rawVacaciones;
  const totalNovedadesDias = diasAusencia + diasIncapEps + diasIncapArl + diasVacaciones;

  const diasBasicoOrdinario = Math.max(0, diasPeriodo - totalNovedadesDias);
  const diasTransporte = diasBasicoOrdinario;

  // Incapacidad EPS: 66.67% del salario diario, con piso legal de 1 SMMLV/30 (Sentencia C-543/2007)
  const smmlvDia = smmlv / 30;
  const incapEpsDia = safeSalary > 0 ? Math.max(salaryDay * (2 / 3), Math.min(salaryDay, smmlvDia)) : 0;

  const pagoDias = salaryDay * diasBasicoOrdinario;
  const pagoIncapEps = incapEpsDia * diasIncapEps;
  const pagoIncapArl = salaryDay * diasIncapArl;
  const pagoVacaciones = salaryDay * diasVacaciones;
  const pagoDiasTransporte = auxilioTransporteDia * diasTransporte;

  const appliedCompensatorio = compensatorioError ? 0 : safeCompensatorio;
  let compensatorioHourValue = salaryHour;
  if (sundayHoursCount > 0) {
    compensatorioHourValue =
      safeCompensatorioMode === 'ocasional'
        ? sundayFullFactorWeightedSum / sundayHoursCount
        : sundayBaseRateWeightedSum / sundayHoursCount;
  }
  const valorHorasCompensatorio = appliedCompensatorio * compensatorioHourValue;
  const baseSalarial =
    pagoHoras + pagoDias + pagoIncapEps + pagoIncapArl + pagoVacaciones - valorHorasCompensatorio;
  const totalDevengado = baseSalarial + pagoDiasTransporte;

  // Tope IBC 25 SMMLV (Ley 797 de 2003 Art. 5) y Fondo de Solidaridad Pensional (>= 4 SMMLV)
  const diasCotizados = Math.max(0, diasPeriodo - diasAusencia);
  const maxIbcPeriod = diasCotizados > 0 ? ((25 * smmlv) / 30) * diasCotizados : 0;
  const ibc =
    maxIbcPeriod > 0
      ? Math.min(Math.max(0, baseSalarial), maxIbcPeriod)
      : Math.max(0, baseSalarial);
  const ibcCapped = maxIbcPeriod > 0 && baseSalarial > maxIbcPeriod;
  const monthlyEquivalentIbc = diasCotizados > 0 ? (ibc / diasCotizados) * 30 : 0;
  const is2027HealthReform = is2027HealthReformActive(referenceDate);
  const saludRate = getEmployeeHealthRate(monthlyEquivalentIbc, smmlv, referenceDate);
  const fspRate = getFspRate(monthlyEquivalentIbc, smmlv);

  const salud = ibc * saludRate;
  const pension = ibc * 0.04;
  const fsp = ibc * fspRate;
  const totalDeducciones = salud + pension + fsp;
  const salarioTotal = baseSalarial - totalDeducciones + pagoDiasTransporte;

  return {
    periodType: safePeriodType,
    sumTotalTipoHora,
    pagoPorTipoHora,
    dayBreakdowns,
    pagoHoras,
    totalHorasDominicales,
    diasPeriodo,
    diasQuincena,
    diasBasicoOrdinario,
    diasTransporte,
    diasCotizados,
    horasMensuales,
    horasSemanales,
    ordinaryHoursPerDay,
    workWeekDays: safeWorkWeekDays,
    flexibleSchedule: safeFlexible,
    mandatoryRestDayOfWeek: safeRestDay,
    salaryDay,
    salaryHour,
    pagoDias,
    pagoIncapEps,
    pagoIncapArl,
    pagoVacaciones,
    pagoDiasTransporte,
    novedades: {
      ausenciaNoRemunerada: diasAusencia,
      incapacidadEps: diasIncapEps,
      incapacidadArl: diasIncapArl,
      vacaciones: diasVacaciones,
    },
    novedadesError,
    compensatorio: appliedCompensatorio,
    compensatorioMode: safeCompensatorioMode,
    valorHorasCompensatorio,
    baseSalarial,
    ibc,
    ibcCapped,
    monthlyEquivalentIbc,
    totalDevengado,
    saludRate,
    salud,
    pension,
    fspRate,
    fsp,
    totalDeducciones,
    salarioTotal,
    smmlv,
    auxilioTransporteLegal,
    legalValuesYear: legalValues.year,
    requestedYear: legalValues.requestedYear,
    legalValuesClamped: legalValues.isClamped,
    is2027HealthReform,
    exceedsTwoSmmlv: safeAuxilio > 0 && safeSalary > 2 * smmlv,
    compensatorioError,
    overtimeDailyExceeded,
    overtimeWeeklyExceeded,
    hasOvertimeCapWarning: overtimeDailyExceeded.length > 0 || overtimeWeeklyExceeded.length > 0,
    recargoDominicalPercent: Math.round(getRecargoDominical(referenceDate) * 100),
    nightStartHour: getNightStartHour(referenceDate),
  };
}

export const ARL_RISK_RATES = {
  1: { label: 'Riesgo I (0,522%)', rate: 0.00522 },
  2: { label: 'Riesgo II (1,044%)', rate: 0.01044 },
  3: { label: 'Riesgo III (2,436%)', rate: 0.02436 },
  4: { label: 'Riesgo IV (4,350%)', rate: 0.0435 },
  5: { label: 'Riesgo V (6,960%)', rate: 0.0696 },
};

// Provisión de prestaciones sociales y costo total empleador (CST + Art. 114-1 E.T.)
export function calculateBenefitsAndEmployerCost(
  payroll,
  { arlRiskClass = 1, exonerated = true } = {}
) {
  const safeRisk = ARL_RISK_RATES[arlRiskClass] ? arlRiskClass : 1;
  const arlRate = ARL_RISK_RATES[safeRisk].rate;
  const ibc = Math.max(0, payroll.ibc || 0);
  const totalDevengado = Math.max(0, payroll.totalDevengado || 0);
  const smmlv = payroll.smmlv || SMMLV_2026;
  const monthlyIbc = payroll.monthlyEquivalentIbc || 0;
  const is2027Reform = Boolean(payroll.is2027HealthReform);

  // Prestaciones sociales (CST Arts. 192, 249, 306)
  // Vacaciones excluyen horas extras, dominicales/festivos y auxilio de transporte (CST Art. 192)
  const baseVacaciones = Math.max(
    0,
    (payroll.pagoDias || 0) +
      (payroll.pagoVacaciones || 0) +
      (payroll.pagoPorTipoHora?.recargo_nocturno || 0)
  );
  const prima = totalDevengado / 12;
  const cesantias = totalDevengado / 12;
  const interesesCesantias = cesantias * 0.12;
  const vacaciones = baseVacaciones / 24;
  const totalPrestaciones = prima + cesantias + interesesCesantias + vacaciones;

  // Aportes empleador (Art. 114-1 E.T.):
  // Hasta 2026: exonerado si IBC mensual < 10 SMMLV; si no, 8,5% salud, 2% SENA, 3% ICBF sobre todo el IBC.
  // Desde 2027 (Ley de Rescate Económico Art. 23): exonerado hasta 3 SMMLV; sobre el exceso
  // aplica tarifa marginal de 15% salud, 3% SENA y 5% ICBF (no exonerados siguen con 8,5%/2%/3% pleno).
  const eps = 1e-6;
  let appliesExoneration = false;
  let exonerationMode = 'none';
  let employerExcessIbc = 0;
  let saludEmpleador = 0;
  let sena = 0;
  let icbf = 0;

  if (is2027Reform) {
    if (exonerated) {
      if (monthlyIbc <= 3 * smmlv + eps) {
        appliesExoneration = true;
        exonerationMode = 'full';
      } else {
        const diasCotizados = payroll.diasCotizados ?? payroll.diasPeriodo ?? payroll.diasQuincena ?? 30;
        const thresholdPeriod = diasCotizados > 0 ? ((3 * smmlv) / 30) * diasCotizados : 0;
        employerExcessIbc = Math.max(0, ibc - thresholdPeriod);
        exonerationMode = 'marginal_2027';
        saludEmpleador = employerExcessIbc * 0.15;
        sena = employerExcessIbc * 0.03;
        icbf = employerExcessIbc * 0.05;
      }
    } else {
      saludEmpleador = ibc * 0.085;
      sena = ibc * 0.02;
      icbf = ibc * 0.03;
    }
  } else {
    appliesExoneration = Boolean(exonerated) && monthlyIbc < 10 * smmlv;
    exonerationMode = appliesExoneration ? 'full' : 'none';
    saludEmpleador = appliesExoneration ? 0 : ibc * 0.085;
    sena = appliesExoneration ? 0 : ibc * 0.02;
    icbf = appliesExoneration ? 0 : ibc * 0.03;
  }

  const pensionEmpleador = ibc * 0.12;
  const arl = ibc * arlRate;
  const caja = ibc * 0.04;
  const totalAportesEmpleador = saludEmpleador + pensionEmpleador + arl + caja + sena + icbf;

  const costoTotalEmpresa = totalDevengado + totalAportesEmpleador + totalPrestaciones;

  return {
    arlRiskClass: safeRisk,
    arlRate,
    appliesExoneration,
    exonerationMode,
    exonerationThresholdSmmlv: is2027Reform ? 3 : 10,
    employerExcessIbc,
    is2027HealthReform: is2027Reform,
    prestaciones: {
      prima,
      cesantias,
      interesesCesantias,
      vacaciones,
      total: totalPrestaciones,
    },
    aportesEmpleador: {
      salud: saludEmpleador,
      pension: pensionEmpleador,
      arl,
      caja,
      sena,
      icbf,
      total: totalAportesEmpleador,
    },
    costoTotalEmpresa,
  };
}

export function getAdjacentPeriodDate(startDateStr, direction = 1, periodType = 'quincenal') {
  const base = startDateStr ? convertInputDate(startDateStr) : new Date();
  const safePeriod = normalizePeriodType(periodType);
  const year = base.getFullYear();
  const month = base.getMonth();
  const day = base.getDate();

  if (safePeriod === 'semanal') {
    return convertDate(addDays(base, direction >= 0 ? 7 : -7));
  }

  if (safePeriod === 'mensual') {
    return convertDate(new Date(year, direction >= 0 ? month + 1 : month - 1, 1));
  }

  if (safePeriod === 'decadal') {
    if (direction >= 0) {
      if (day <= 10) return convertDate(new Date(year, month, 11));
      if (day <= 20) return convertDate(new Date(year, month, 21));
      return convertDate(new Date(year, month + 1, 1));
    }
    if (day <= 10) return convertDate(new Date(year, month - 1, 21));
    if (day <= 20) return convertDate(new Date(year, month, 1));
    return convertDate(new Date(year, month, 11));
  }

  const isFirstHalf = day <= 15;
  if (direction >= 0) {
    if (isFirstHalf) {
      return convertDate(new Date(year, month, 16));
    }
    return convertDate(new Date(year, month + 1, 1));
  }

  if (isFirstHalf) {
    return convertDate(new Date(year, month - 1, 16));
  }
  return convertDate(new Date(year, month, 1));
}

export function getAdjacentQuincenaDate(startDateStr, direction = 1) {
  return getAdjacentPeriodDate(startDateStr, direction, 'quincenal');
}

export function formatCOPInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Number(digits));
}

export function parseCOPInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return String(Number(digits));
}

export function applyRotational2x2x2(days) {
  return days.map((day, idx) => {
    const phase = idx % 6;
    if (phase < 2) {
      const updated = { ...day, worked: true, startHour: 6, endHour: 18, lunchHours: 0 };
      return { ...updated, numHours: getNetWorkedHours(updated) };
    }
    if (phase < 4) {
      const updated = { ...day, worked: true, startHour: 18, endHour: 6, lunchHours: 0 };
      return { ...updated, numHours: getNetWorkedHours(updated) };
    }
    return { ...day, worked: false, startHour: 6, endHour: 18, lunchHours: 0, numHours: 0 };
  });
}

export function formatCOP(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Math.round(Number.isFinite(amount) ? amount : 0));
}

export function buildPlainTextSummary(payroll, startDate, endDate) {
  const periodMeta = PERIOD_META[normalizePeriodType(payroll.periodType)];
  const diasPeriodo = payroll.diasPeriodo ?? payroll.diasQuincena;
  const diasBasico = payroll.diasBasicoOrdinario ?? diasPeriodo;
  const diasTransp = payroll.diasTransporte ?? diasPeriodo;
  const lines = [
    `Desprendible estimado · ${periodMeta.label} (${startDate} a ${endDate})`,
    `Divisor: ${payroll.horasMensuales} h/mes · Valor hora: ${formatCOP(payroll.salaryHour)}`,
    '',
    'DEVENGADO:',
    `- Salario básico (${diasBasico} días): ${formatCOP(payroll.pagoDias)}`,
  ];

  if (payroll.pagoIncapEps > 0) {
    lines.push(
      `- Incapacidad EPS (${payroll.novedades.incapacidadEps} días): ${formatCOP(payroll.pagoIncapEps)}`
    );
  }
  if (payroll.pagoIncapArl > 0) {
    lines.push(
      `- Incapacidad ARL (${payroll.novedades.incapacidadArl} días): ${formatCOP(payroll.pagoIncapArl)}`
    );
  }
  if (payroll.pagoVacaciones > 0) {
    lines.push(
      `- Vacaciones (${payroll.novedades.vacaciones} días): ${formatCOP(payroll.pagoVacaciones)}`
    );
  }

  for (const [key, label] of Object.entries(HOUR_CATEGORY_LABELS)) {
    const count = payroll.sumTotalTipoHora[key];
    if (count > 0) {
      lines.push(`- ${label} (${formatHours(count)} h): ${formatCOP(payroll.pagoPorTipoHora[key])}`);
    }
  }

  if (payroll.compensatorio > 0) {
    const modeLabel =
      payroll.compensatorioMode === 'ocasional' ? 'ocasional, Art. 180' : 'habitual, Art. 181';
    lines.push(
      `- Ajuste compensatorio (${modeLabel}, -${formatHours(payroll.compensatorio)} h): -${formatCOP(payroll.valorHorasCompensatorio)}`
    );
  }

  if (payroll.pagoDiasTransporte > 0) {
    lines.push(`- Auxilio de transporte (${diasTransp} días): ${formatCOP(payroll.pagoDiasTransporte)}`);
  }

  lines.push(`Total devengado: ${formatCOP(payroll.totalDevengado)}`);
  lines.push('');
  lines.push(
    `DEDUCCIONES${payroll.ibcCapped ? ' (IBC tope 25 SMMLV)' : ''}:`
  );
  const saludPct = Number(((payroll.saludRate ?? 0.04) * 100).toFixed(1));
  lines.push(`- Salud (${saludPct}%): -${formatCOP(payroll.salud)}`);
  lines.push(`- Pensión (4%): -${formatCOP(payroll.pension)}`);
  if (payroll.fsp > 0) {
    const fspPct = Number((payroll.fspRate * 100).toFixed(1));
    lines.push(`- Fondo de Solidaridad Pensional (${fspPct}%): -${formatCOP(payroll.fsp)}`);
  }
  lines.push(`Total deducciones: -${formatCOP(payroll.totalDeducciones)}`);
  lines.push('');
  lines.push(`NETO A PAGAR ESTIMADO: ${formatCOP(payroll.salarioTotal)}`);

  return lines.join('\n');
}
