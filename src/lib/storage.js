import {
  buildInitialDays,
  applyRotational2x2x2,
  getNetWorkedHours,
  normalizeHalfHour,
  normalizePeriodType,
  normalizeRestDayOfWeek,
  roundToHalf,
} from './payroll.js';

export const STORAGE_KEY = 'calculadora-salario:v2';

export const PRESET_DEFAULTS = {
  office: { startHour: 8, endHour: 17, lunchHours: 1 },
  morning: { startHour: 6, endHour: null, lunchHours: 0 },
  afternoon: { startHour: 14, endHour: null, lunchHours: 0 },
  night: { startHour: 22, endHour: null, lunchHours: 0 },
  rotational_2x2x2: { startHour: 6, endHour: 18, lunchHours: 0, isRotational: true },
};

export function buildDaysForPreset(
  startDate,
  activePreset,
  { periodType = 'quincenal', skipRestDays, skipSaturdays, mandatoryRestDayOfWeek = 0 } = {}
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

export const EMPTY_NOVEDADES = {
  ausenciaNoRemunerada: 0,
  incapacidadEps: 0,
  incapacidadArl: 0,
  vacaciones: 0,
};

export function serializeStateToParams(state) {
  const params = new URLSearchParams();
  const safePeriodType = normalizePeriodType(state.periodType);
  if (safePeriodType !== 'quincenal') params.set('pt', safePeriodType);
  if (state.salaryMonth) params.set('s', String(state.salaryMonth));
  if (state.auxilioTransporte !== undefined && state.auxilioTransporte !== '') {
    params.set('a', String(state.auxilioTransporte));
  }
  if (state.startDate) params.set('d', state.startDate);
  params.set('p', state.activePreset === null ? 'none' : state.activePreset);
  params.set('sr', state.skipRestDays ? '1' : '0');
  params.set('ss', state.skipSaturdays ? '1' : '0');
  if (state.flexibleSchedule) params.set('fl', '1');
  const safeRestDay = normalizeRestDayOfWeek(state.mandatoryRestDayOfWeek ?? 0);
  if (safeRestDay !== 0) params.set('rd', String(safeRestDay));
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

  if (Array.isArray(state.days) && state.startDate) {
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

export function saveStateToStorage(state) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadStateFromStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.days)) return null;
    if (!parsed.startDate || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.startDate)) return null;
    return {
      ...parsed,
      periodType: normalizePeriodType(parsed.periodType),
      mandatoryRestDayOfWeek: normalizeRestDayOfWeek(parsed.mandatoryRestDayOfWeek ?? 0),
      novedades: { ...EMPTY_NOVEDADES, ...(parsed.novedades || {}) },
    };
  } catch {
    return null;
  }
}
