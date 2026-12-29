import { normalizeRestDayOfWeek } from './payroll/calendar.js';
import { normalizePeriodType } from './payroll/periods.js';
import {
  EMPTY_MANUAL_HOURS,
  EMPTY_NOVEDADES,
  MANUAL_HOUR_KEYS,
  PRESET_DEFAULTS,
  buildDaysForPreset,
  getNetWorkedHours,
  normalizeHalfHour,
  normalizeInputMode,
  normalizeManualHours,
  parseManualHourValue,
  roundToHalf,
} from './payroll/shifts.js';

export { EMPTY_MANUAL_HOURS, EMPTY_NOVEDADES, PRESET_DEFAULTS, buildDaysForPreset };

export const STORAGE_KEY = 'calculadora-salario:v2';

function encodeDayOverrides(days, baseDays) {
  const parts = [];
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    const b = baseDays[i];
    if (!b) continue;
    const same =
      Boolean(d.worked) === Boolean(b.worked) &&
      d.startHour === b.startHour &&
      d.endHour === b.endHour &&
      d.lunchHours === b.lunchHours;
    if (!same) {
      parts.push(`${i}:${d.worked ? 1 : 0}:${d.startHour}:${d.endHour}:${d.lunchHours}`);
    }
  }
  return parts.join(',');
}

function applyDayOverrides(baseDays, overridesStr) {
  if (!overridesStr) return baseDays;
  const next = baseDays.map((d) => ({ ...d }));
  for (const token of overridesStr.split(',')) {
    const [idxRaw, workedRaw, startRaw, endRaw, lunchRaw] = token.split(':');
    const idx = Number(idxRaw);
    if (!Number.isInteger(idx) || idx < 0 || idx >= next.length) continue;
    const updated = {
      ...next[idx],
      worked: workedRaw === '1',
      startHour: normalizeHalfHour(Number(startRaw), next[idx].startHour),
      endHour: normalizeHalfHour(Number(endRaw), next[idx].endHour),
      lunchHours: Math.max(0, roundToHalf(Number(lunchRaw) || 0)),
    };
    next[idx] = { ...updated, numHours: getNetWorkedHours(updated) };
  }
  return next;
}

export function serializeStateToParams(state) {
  const params = new URLSearchParams();
  const safePeriodType = normalizePeriodType(state.periodType);
  const safeInputMode = normalizeInputMode(state.inputMode);
  if (safePeriodType !== 'quincenal') params.set('pt', safePeriodType);
  if (state.salaryMonth) params.set('s', String(state.salaryMonth));
  if (state.auxilioTransporte !== undefined && state.auxilioTransporte !== '') {
    params.set('a', String(state.auxilioTransporte));
  }
  if (state.startDate) params.set('d', state.startDate);

  if (safeInputMode === 'totals') {
    params.set('m', 'totals');
    const mhTuple = MANUAL_HOUR_KEYS.map((key) => parseManualHourValue(state.manualHours?.[key]));
    if (mhTuple.some((v) => v > 0)) {
      params.set('mh', mhTuple.join(':'));
    }
  } else {
    params.set('p', state.activePreset === null ? 'none' : state.activePreset);
    params.set('sr', state.skipRestDays ? '1' : '0');
    params.set('ss', state.skipSaturdays ? '1' : '0');
    if (state.flexibleSchedule) params.set('fl', '1');
    const safeRestDay = normalizeRestDayOfWeek(state.mandatoryRestDayOfWeek ?? 0);
    if (safeRestDay !== 0) params.set('rd', String(safeRestDay));
  }

  if (Number(state.compensatorio) > 0) {
    params.set('c', String(state.compensatorio));
    params.set('cm', state.compensatorioMode === 'ocasional' ? 'ocasional' : 'habitual');
  }

  const nov = state.novedades || EMPTY_NOVEDADES;
  const novTuple = [
    Number(nov.ausenciaNoRemunerada) || 0,
    Number(nov.incapacidadEps) || 0,
    Number(nov.incapacidadArl) || 0,
    Number(nov.vacaciones) || 0,
  ];
  if (novTuple.some((n) => n > 0)) {
    params.set('n', novTuple.join(':'));
  }

  if (safeInputMode === 'daily' && Array.isArray(state.days) && state.startDate) {
    const safeRestDay = normalizeRestDayOfWeek(state.mandatoryRestDayOfWeek ?? 0);
    const baseDays = buildDaysForPreset(state.startDate, state.activePreset, {
      periodType: safePeriodType,
      skipRestDays: state.skipRestDays,
      skipSaturdays: state.skipSaturdays,
      mandatoryRestDayOfWeek: safeRestDay,
    });
    const overrides = encodeDayOverrides(state.days, baseDays);
    if (overrides) params.set('o', overrides);
  }

  return params.toString();
}

export function deserializeStateFromParams(searchStr) {
  if (!searchStr) return null;
  const params = new URLSearchParams(searchStr.startsWith('?') ? searchStr.slice(1) : searchStr);
  if (!params.has('d') && !params.has('s')) return null;

  const dateParam = params.get('d');
  const isValidDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam);
  if (!isValidDate) return null;

  const periodType = normalizePeriodType(params.get('pt'));
  const inputMode = normalizeInputMode(params.get('m'));
  const presetRaw = params.get('p');
  const activePreset =
    presetRaw === 'none'
      ? null
      : presetRaw && Object.prototype.hasOwnProperty.call(PRESET_DEFAULTS, presetRaw)
        ? presetRaw
        : 'morning';

  const skipRestDays = params.get('sr') !== '0';
  const skipSaturdays = params.get('ss') === '1';
  const flexibleSchedule = skipSaturdays && params.get('fl') === '1';
  const mandatoryRestDayOfWeek = normalizeRestDayOfWeek(params.get('rd') ?? 0);

  const baseDays = buildDaysForPreset(dateParam, activePreset, {
    periodType,
    skipRestDays,
    skipSaturdays,
    mandatoryRestDayOfWeek,
  });
  const days = applyDayOverrides(baseDays, params.get('o'));

  const mhRaw = params.get('mh');
  const manualHours = { ...EMPTY_MANUAL_HOURS };
  if (mhRaw) {
    const parts = mhRaw.split(':');
    MANUAL_HOUR_KEYS.forEach((key, idx) => {
      manualHours[key] = parseManualHourValue(parts[idx]);
    });
  }

  const novRaw = params.get('n');
  const novParts = novRaw ? novRaw.split(':').map((v) => Math.max(0, Math.floor(Number(v) || 0))) : [];
  const novedades = {
    ausenciaNoRemunerada: novParts[0] || 0,
    incapacidadEps: novParts[1] || 0,
    incapacidadArl: novParts[2] || 0,
    vacaciones: novParts[3] || 0,
  };

  return {
    periodType,
    inputMode,
    manualHours,
    salaryMonth: params.get('s') ?? '',
    auxilioTransporte: params.get('a') ?? '0',
    startDate: dateParam,
    activePreset,
    skipRestDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    compensatorio: params.get('c') ?? '0',
    compensatorioMode: params.get('cm') === 'ocasional' ? 'ocasional' : 'habitual',
    novedades,
    days,
  };
}

function resolveStorage(storage) {
  if (storage) return storage;
  return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
}

export function saveStateToStorage(state, storage = null) {
  try {
    const target = resolveStorage(storage);
    if (!target || typeof target.setItem !== 'function') return;
    target.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadStateFromStorage(storage = null) {
  try {
    const target = resolveStorage(storage);
    if (!target || typeof target.getItem !== 'function') return null;
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.days)) return null;
    if (!parsed.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.startDate)) return null;
    return {
      ...parsed,
      periodType: normalizePeriodType(parsed.periodType),
      inputMode: normalizeInputMode(parsed.inputMode),
      manualHours: normalizeManualHours(parsed.manualHours),
      mandatoryRestDayOfWeek: normalizeRestDayOfWeek(parsed.mandatoryRestDayOfWeek ?? 0),
      novedades: { ...EMPTY_NOVEDADES, ...(parsed.novedades || {}) },
    };
  } catch {
    return null;
  }
}
