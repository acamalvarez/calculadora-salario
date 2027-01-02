import {
  convertDate,
  convertInputDate,
  esDiaDescansoObligatorio,
  getHolidayName,
  getIsoWeekKey,
  normalizeRestDayOfWeek,
} from './calendar.js';
import { esHoraNocturna, getHorasOrdinariasDia, getHorasSemanales } from './legalRules.js';
import { buildPeriodDates, normalizePeriodType } from './periods.js';

export const SLOT_MINUTES = 30;
export const SLOT_HOURS = 0.5;
export const HALF_HOUR_OPTIONS = Array.from({ length: 48 }, (_, i) => i * 0.5);
export const LUNCH_OPTIONS = [0, 0.5, 1, 1.5, 2];

export const PRESET_DEFAULTS = {
  office: { startHour: 8, endHour: 17, lunchHours: 1, forceSkipSaturdays: true },
  morning: { startHour: 6, endHour: null, lunchHours: 0, forceSkipSaturdays: false },
  afternoon: { startHour: 14, endHour: null, lunchHours: 0, forceSkipSaturdays: false },
  night: { startHour: 22, endHour: null, lunchHours: 0, forceSkipSaturdays: false },
  rotational_2x2x2: { startHour: 6, endHour: 18, lunchHours: 0, isRotational: true, forceSkipSaturdays: false },
};

export const EMPTY_NOVEDADES = {
  ausenciaNoRemunerada: 0,
  incapacidadEps: 0,
  incapacidadArl: 0,
  vacaciones: 0,
};

const NOVEDAD_KEYS = [
  'ausenciaNoRemunerada',
  'incapacidadEps',
  'incapacidadArl',
  'vacaciones',
];

export const MANUAL_HOUR_KEYS = [
  'recargo_nocturno',
  'extra_diurna',
  'extra_nocturna',
  'dominical_diurna',
  'extra_dominical_diurna',
  'dominical_nocturna',
  'extra_dominical_nocturna',
];

export const EMPTY_MANUAL_HOURS = {
  recargo_nocturno: 0,
  extra_diurna: 0,
  extra_nocturna: 0,
  dominical_diurna: 0,
  extra_dominical_diurna: 0,
  dominical_nocturna: 0,
  extra_dominical_nocturna: 0,
};

export function normalizeInputMode(mode) {
  return mode === 'totals' ? 'totals' : 'daily';
}

export function parseManualHourValue(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return 0;
    return Math.round(raw * 100) / 100;
  }
  const normalized = String(raw ?? '').trim().replace(',', '.');
  if (!normalized) return 0;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100) / 100;
}

export function sanitizeManualHourInput(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9.,]/g, '');
  if (!cleaned) return '';
  const sepIndex = cleaned.search(/[.,]/);
  if (sepIndex === -1) return cleaned;
  const intPart = cleaned.slice(0, sepIndex);
  const sepChar = cleaned[sepIndex];
  const decPart = cleaned.slice(sepIndex + 1).replace(/[.,]/g, '').slice(0, 2);
  return `${intPart}${sepChar}${decPart}`;
}

export function normalizeManualHours(raw) {
  const next = {};
  for (const key of MANUAL_HOUR_KEYS) {
    next[key] = parseManualHourValue(raw?.[key]);
  }
  return next;
}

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
  const num = Number(hours);
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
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

export function isOvertimeType(tipo) {
  return (
    tipo === 'extra_diurna' ||
    tipo === 'extra_nocturna' ||
    tipo === 'extra_dominical_diurna' ||
    tipo === 'extra_dominical_nocturna'
  );
}

function getDefaultPresetHoursForDate(dateObj, workWeekDays) {
  const daily = getHorasOrdinariasDia(dateObj, workWeekDays, false);
  if (workWeekDays === 6 && dateObj.getDay() === 6) {
    const weekly = getHorasSemanales(dateObj);
    if (6 * daily > weekly) {
      return Math.max(0, roundToHalf(weekly - 5 * daily));
    }
  }
  return daily;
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
      numHours !== null
        ? Math.max(0, roundToHalf(numHours))
        : getDefaultPresetHoursForDate(dateObj, workWeekDays);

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

export function buildDaysForPreset(
  startDate,
  activePreset,
  {
    periodType = 'quincenal',
    skipRestDays = true,
    skipSaturdays = false,
    mandatoryRestDayOfWeek = 0,
  } = {}
) {
  const safePeriodType = normalizePeriodType(periodType);
  const safeRestDay = normalizeRestDayOfWeek(mandatoryRestDayOfWeek);

  if (activePreset === null) {
    return buildInitialDays(startDate, {
      periodType: safePeriodType,
      skipSundaysAndHolidays: skipRestDays,
      skipSaturdays,
      mandatoryRestDayOfWeek: safeRestDay,
      startHour: 6,
      lunchHours: 0,
      numHours: 0,
    });
  }

  if (activePreset === 'rotational_2x2x2') {
    const base = buildInitialDays(startDate, {
      periodType: safePeriodType,
      skipSundaysAndHolidays: false,
      skipSaturdays: false,
      mandatoryRestDayOfWeek: safeRestDay,
      startHour: 6,
      endHour: 18,
      lunchHours: 0,
    });
    return applyRotational2x2x2(base);
  }

  const presetConfig = PRESET_DEFAULTS[activePreset] || PRESET_DEFAULTS.morning;
  return buildInitialDays(startDate, {
    periodType: safePeriodType,
    skipSundaysAndHolidays: skipRestDays,
    skipSaturdays,
    mandatoryRestDayOfWeek: safeRestDay,
    startHour: presetConfig.startHour,
    endHour: presetConfig.endHour,
    lunchHours: presetConfig.lunchHours,
  });
}

export function clampNovedades(nov, maxDays) {
  let remaining = Math.max(0, maxDays);
  const next = {};
  for (const key of NOVEDAD_KEYS) {
    const val = Math.max(0, Math.floor(Number(nov?.[key]) || 0));
    const clamped = Math.min(val, remaining);
    next[key] = clamped;
    remaining -= clamped;
  }
  return next;
}

export function applyPresetToDays(days, preset, { skipRestDays = true, skipSaturdays = false } = {}) {
  if (preset.isRotational) {
    return applyRotational2x2x2(days);
  }

  const nextSkipSaturdays = preset.forceSkipSaturdays ? true : skipSaturdays;
  const nextWorkWeekDays = nextSkipSaturdays ? 5 : 6;

  return days.map((day) => {
    const dateObj = convertInputDate(day.date);
    const defaultHours = getDefaultPresetHoursForDate(dateObj, nextWorkWeekDays);
    const startHour = preset.startHour;
    const lunchHours = preset.lunchHours ?? 0;
    const endHour =
      preset.endHour !== null && preset.endHour !== undefined
        ? preset.endHour
        : normalizeHalfHour(startHour + defaultHours + lunchHours, startHour);
    const shouldRest =
      (skipRestDays && day.isRestDay) || (nextSkipSaturdays && day.isSaturday);

    const updated = {
      ...day,
      worked: !shouldRest,
      startHour,
      endHour,
      lunchHours,
    };
    return {
      ...updated,
      numHours: getNetWorkedHours(updated),
    };
  });
}

export function toggleRestDays(days, skipRestDays, { skipSaturdays = false } = {}) {
  return days.map((day) => {
    if (!day.isRestDay) return day;
    const shouldRest = skipRestDays || (skipSaturdays && day.isSaturday);
    const updated = {
      ...day,
      worked: !shouldRest,
    };
    return {
      ...updated,
      numHours: getNetWorkedHours(updated),
    };
  });
}

export function toggleSaturdays(
  days,
  skipSaturdays,
  { skipRestDays = true, activePreset = null } = {}
) {
  const nextWorkWeekDays = skipSaturdays ? 5 : 6;
  const presetConfig = activePreset ? PRESET_DEFAULTS[activePreset] : null;
  const shouldClearOfficePreset = !skipSaturdays && activePreset === 'office';

  return days.map((day) => {
    const dateObj = convertInputDate(day.date);
    const defaultHours = getDefaultPresetHoursForDate(dateObj, nextWorkWeekDays);

    let worked = day.worked;
    if (day.isSaturday) {
      const shouldRest = skipSaturdays || (skipRestDays && day.isRestDay);
      worked = !shouldRest;
    }

    let endHour = day.endHour;
    if (presetConfig && presetConfig.endHour === null) {
      endHour = normalizeHalfHour(
        day.startHour + defaultHours + (day.lunchHours || 0),
        day.startHour
      );
    } else if (shouldClearOfficePreset) {
      endHour = normalizeHalfHour(
        day.startHour + defaultHours + (day.lunchHours || 0),
        day.startHour
      );
    }

    const updated = {
      ...day,
      worked,
      endHour,
    };
    return {
      ...updated,
      numHours: getNetWorkedHours(updated),
    };
  });
}

export function copyDayScheduleToWorked(days, sourceIndex) {
  const source = days[sourceIndex];
  if (!source) return days;
  return days.map((day) => {
    if (day.worked === false) return day;
    const updated = {
      ...day,
      startHour: source.startHour,
      endHour: source.endHour,
      lunchHours: source.lunchHours,
    };
    return {
      ...updated,
      numHours: getNetWorkedHours(updated),
    };
  });
}

export function clearAllDays(days) {
  return days.map((day) => ({ ...day, worked: false, numHours: 0 }));
}

export const PART_TIME_PRESET_WEEKDAYS = {
  1: [3],
  2: [2, 4],
  3: [1, 3, 5],
};

export function applyPartTimeDaysPerWeek(
  days,
  daysPerWeek,
  { startHour = 8, endHour = 17, lunchHours = 1 } = {}
) {
  const safeDaysPerWeek = PART_TIME_PRESET_WEEKDAYS[daysPerWeek] ? Number(daysPerWeek) : 1;
  const targetWeekdays = PART_TIME_PRESET_WEEKDAYS[safeDaysPerWeek];
  const safeStart = normalizeHalfHour(startHour, 8);
  const safeEnd = normalizeHalfHour(endHour, 17);
  const safeLunch = Math.max(0, roundToHalf(lunchHours));

  // Group days by ISO week and substitute target-weekday holiday collisions within each week
  const selectedIndexes = new Set();
  const weekGroups = new Map();
  days.forEach((day, idx) => {
    const weekKey = getIsoWeekKey(convertInputDate(day.date));
    if (!weekGroups.has(weekKey)) {
      weekGroups.set(weekKey, []);
    }
    weekGroups.get(weekKey).push(idx);
    if (targetWeekdays.includes(day.dayOfWeek) && !day.holidayName) {
      selectedIndexes.add(idx);
    }
  });

  for (const weekIndexes of weekGroups.values()) {
    let remainingReplacements = weekIndexes.filter(
      (idx) => targetWeekdays.includes(days[idx].dayOfWeek) && Boolean(days[idx].holidayName)
    ).length;

    if (remainingReplacements <= 0) continue;

    for (const idx of weekIndexes) {
      if (remainingReplacements <= 0) break;
      if (!days[idx].isRestDay && !days[idx].isSaturday && !selectedIndexes.has(idx)) {
        selectedIndexes.add(idx);
        remainingReplacements -= 1;
      }
    }
    for (const idx of weekIndexes) {
      if (remainingReplacements <= 0) break;
      if (!days[idx].isRestDay && !selectedIndexes.has(idx)) {
        selectedIndexes.add(idx);
        remainingReplacements -= 1;
      }
    }
  }

  if (days.length > 0 && days.length <= 7 && selectedIndexes.size < safeDaysPerWeek) {
    for (let i = 0; i < days.length && selectedIndexes.size < safeDaysPerWeek; i++) {
      if (!days[i].isRestDay && !selectedIndexes.has(i)) {
        selectedIndexes.add(i);
      }
    }
    for (let i = 0; i < days.length && selectedIndexes.size < safeDaysPerWeek; i++) {
      if (targetWeekdays.includes(days[i].dayOfWeek) && !selectedIndexes.has(i)) {
        selectedIndexes.add(i);
      }
    }
  }

  return days.map((day, idx) => {
    const worked = selectedIndexes.has(idx);
    if (!worked) {
      return { ...day, worked: false, numHours: 0 };
    }
    const updated = {
      ...day,
      worked: true,
      startHour: safeStart,
      endHour: safeEnd,
      lunchHours: safeLunch,
    };
    return {
      ...updated,
      numHours: getNetWorkedHours(updated),
    };
  });
}
