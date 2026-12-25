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

export function resolveSafeDate(dateOrStr) {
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
