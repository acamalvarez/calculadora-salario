import { convertDate, normalizeRestDayOfWeek } from './payroll/calendar.js';
import {
  ARL_RISK_RATES,
  normalizeContractType,
  syncLegalWagesForYearChange,
} from './payroll/legalRules.js';
import {
  getInitialPeriodDate,
  getLegalValuesForPeriod,
  normalizePeriodType,
} from './payroll/periods.js';
import {
  EMPTY_MANUAL_HOURS,
  EMPTY_NOVEDADES,
  MANUAL_HOUR_KEYS,
  PRESET_DEFAULTS,
  applyPartTimeDaysPerWeek,
  buildDaysForPreset,
  clearAllDays,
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
  const safeContractType = normalizeContractType(state.contractType);
  const isPartTime = safeContractType === 'por_dias';

  if (safePeriodType !== 'quincenal') params.set('pt', safePeriodType);
  if (isPartTime) {
    params.set('ct', 'por_dias');
    if (state.dailySalary !== undefined && state.dailySalary !== '') {
      params.set('ds', String(state.dailySalary));
    }
    if (state.includeProportionalSundayRest === false) {
      params.set('srp', '0');
    }
    if (state.hasSubsidizedOrBeneficiaryHealth === false) {
      params.set('hs', '0');
    }
    if (
      state.monthlyWorkedDaysOverride !== undefined &&
      state.monthlyWorkedDaysOverride !== null &&
      state.monthlyWorkedDaysOverride !== ''
    ) {
      params.set('md', String(state.monthlyWorkedDaysOverride));
    }
  }

  if (state.salaryMonth) params.set('s', String(state.salaryMonth));
  if (state.auxilioTransporte !== undefined && state.auxilioTransporte !== '') {
    params.set('a', String(state.auxilioTransporte));
  }
  if (state.forceExtralegalAuxilio === true) {
    params.set('xa', '1');
  }
  if (state.startDate) params.set('d', state.startDate);

  if (safeInputMode === 'totals') {
    params.set('m', 'totals');
    const mhTuple = MANUAL_HOUR_KEYS.map((key) => parseManualHourValue(state.manualHours?.[key]));
    if (mhTuple.some((v) => v > 0)) {
      params.set('mh', mhTuple.join(':'));
    }
    if (
      isPartTime &&
      state.manualWorkedDays !== undefined &&
      state.manualWorkedDays !== null &&
      state.manualWorkedDays !== ''
    ) {
      params.set('wd', String(state.manualWorkedDays));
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

  const rawArl = Number(state.arlRiskClass);
  if (ARL_RISK_RATES[rawArl] && rawArl !== 1) {
    params.set('arl', String(rawArl));
  }
  if (state.exonerated === false) {
    params.set('ex', '0');
  }

  if (safeInputMode === 'daily' && Array.isArray(state.days) && state.startDate) {
    const safeRestDay = normalizeRestDayOfWeek(state.mandatoryRestDayOfWeek ?? 0);
    const baseDays = isPartTime
      ? clearAllDays(
          buildDaysForPreset(state.startDate, null, {
            periodType: safePeriodType,
            skipRestDays: state.skipRestDays,
            skipSaturdays: state.skipSaturdays,
            mandatoryRestDayOfWeek: safeRestDay,
          })
        )
      : buildDaysForPreset(state.startDate, state.activePreset, {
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
  const contractType = normalizeContractType(params.get('ct'));
  const isPartTime = contractType === 'por_dias';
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

  const rawBaseDays = buildDaysForPreset(dateParam, isPartTime ? null : activePreset, {
    periodType,
    skipRestDays,
    skipSaturdays,
    mandatoryRestDayOfWeek,
  });
  const baseDays = isPartTime ? clearAllDays(rawBaseDays) : rawBaseDays;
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

  const rawArl = Number(params.get('arl'));
  const arlRiskClass = ARL_RISK_RATES[rawArl] ? rawArl : 1;
  const exonerated = params.get('ex') !== '0';
  const forceExtralegalAuxilio = params.get('xa') === '1';

  return {
    periodType,
    inputMode,
    contractType,
    dailySalary: params.get('ds') ?? '',
    includeProportionalSundayRest: params.get('srp') !== '0',
    hasSubsidizedOrBeneficiaryHealth: params.get('hs') !== '0',
    monthlyWorkedDaysOverride: params.get('md') ?? '',
    manualWorkedDays: params.get('wd') ?? '',
    manualHours,
    salaryMonth: params.get('s') ?? '',
    auxilioTransporte: params.get('a') ?? '0',
    forceExtralegalAuxilio,
    startDate: dateParam,
    activePreset,
    skipRestDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    compensatorio: params.get('c') ?? '0',
    compensatorioMode: params.get('cm') === 'ocasional' ? 'ocasional' : 'habitual',
    novedades,
    arlRiskClass,
    exonerated,
    days,
  };
}

function resolveStorage(storage) {
  if (storage) return storage;
  return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
}

export function saveStateToStorage(state, storage = null, now = new Date()) {
  try {
    const target = resolveStorage(storage);
    if (!target || typeof target.setItem !== 'function') return;
    target.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        savedAt: convertDate(now),
      })
    );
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
      savedAt:
        typeof parsed.savedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.savedAt)
          ? parsed.savedAt
          : null,
      partTimeDaysPerWeek: [1, 2, 3].includes(Number(parsed.partTimeDaysPerWeek))
        ? Number(parsed.partTimeDaysPerWeek)
        : null,
      periodType: normalizePeriodType(parsed.periodType),
      inputMode: normalizeInputMode(parsed.inputMode),
      contractType: normalizeContractType(parsed.contractType),
      dailySalary:
        parsed.dailySalary !== undefined && parsed.dailySalary !== null
          ? String(parsed.dailySalary)
          : '',
      includeProportionalSundayRest:
        parsed.includeProportionalSundayRest !== undefined
          ? Boolean(parsed.includeProportionalSundayRest)
          : true,
      hasSubsidizedOrBeneficiaryHealth:
        parsed.hasSubsidizedOrBeneficiaryHealth !== undefined
          ? Boolean(parsed.hasSubsidizedOrBeneficiaryHealth)
          : true,
      monthlyWorkedDaysOverride:
        parsed.monthlyWorkedDaysOverride !== undefined && parsed.monthlyWorkedDaysOverride !== null
          ? String(parsed.monthlyWorkedDaysOverride)
          : '',
      manualWorkedDays:
        parsed.manualWorkedDays !== undefined && parsed.manualWorkedDays !== null
          ? String(parsed.manualWorkedDays)
          : '',
      forceExtralegalAuxilio: Boolean(parsed.forceExtralegalAuxilio),
      manualHours: normalizeManualHours(parsed.manualHours),
      mandatoryRestDayOfWeek: normalizeRestDayOfWeek(parsed.mandatoryRestDayOfWeek ?? 0),
      novedades: { ...EMPTY_NOVEDADES, ...(parsed.novedades || {}) },
    };
  } catch {
    return null;
  }
}

function projectCustomPartTimeWeekdays(baseDays, sourceDays, skipRestDays) {
  const workedTemplates = new Map();
  let workedHolidaySample = null;
  for (const day of sourceDays) {
    if (day.worked === false || getNetWorkedHours(day) <= 0) continue;
    if (day.holidayName && workedHolidaySample === null) {
      workedHolidaySample = day;
      continue;
    }
    if (!workedTemplates.has(day.dayOfWeek)) {
      workedTemplates.set(day.dayOfWeek, day);
    }
  }
  for (const day of sourceDays) {
    if (day.worked === false || getNetWorkedHours(day) <= 0) continue;
    if (!workedTemplates.has(day.dayOfWeek)) {
      workedTemplates.set(day.dayOfWeek, day);
    }
  }

  const projected = clearAllDays(baseDays).map((day) => {
    if (day.holidayName && skipRestDays && !workedHolidaySample) {
      return day;
    }
    const tpl = workedTemplates.get(day.dayOfWeek);
    if (!tpl) return day;
    const updated = {
      ...day,
      worked: true,
      startHour: normalizeHalfHour(tpl.startHour, 8),
      endHour: normalizeHalfHour(tpl.endHour, 17),
      lunchHours: Math.max(0, roundToHalf(Number(tpl.lunchHours) || 0)),
    };
    return { ...updated, numHours: getNetWorkedHours(updated) };
  });

  if (projected.some((d) => d.worked && getNetWorkedHours(d) > 0)) {
    return projected;
  }
  return applyPartTimeDaysPerWeek(baseDays, 1);
}

export function reconcileStoredStateForDate(storedState, today = new Date()) {
  if (!storedState) {
    return { state: null, rolledOverFromYear: null };
  }

  const todayYear = today.getFullYear();
  const periodType = normalizePeriodType(storedState.periodType);
  const contractType = normalizeContractType(storedState.contractType);
  const savedAtYear = storedState.savedAt ? Number(storedState.savedAt.slice(0, 4)) : null;
  const storedLegal = getLegalValuesForPeriod(storedState.startDate, periodType);

  const shouldRollOver =
    storedLegal.requestedYear < todayYear &&
    (savedAtYear === null || savedAtYear < todayYear);

  if (!shouldRollOver) {
    return { state: storedState, rolledOverFromYear: null };
  }

  const nextStartDate = getInitialPeriodDate(today, periodType);
  const nextLegal = getLegalValuesForPeriod(nextStartDate, periodType);
  const synced = syncLegalWagesForYearChange({
    prevLegal: storedLegal,
    nextLegal,
    salaryMonth: storedState.salaryMonth,
    auxilioTransporte: storedState.auxilioTransporte,
    dailySalary: storedState.dailySalary,
    fillEmpty: true,
  });

  const skipRestDays = storedState.skipRestDays !== false;
  const skipSaturdays = Boolean(storedState.skipSaturdays);
  const mandatoryRestDayOfWeek = normalizeRestDayOfWeek(storedState.mandatoryRestDayOfWeek ?? 0);
  const hadWorkedDays =
    Array.isArray(storedState.days) &&
    storedState.days.some((d) => d.worked !== false && getNetWorkedHours(d) > 0);

  let nextDays;
  let partTimeUpdates = {};
  let nextActivePreset = storedState.activePreset;

  if (contractType === 'por_dias') {
    const baseDays = buildDaysForPreset(nextStartDate, null, {
      periodType,
      skipRestDays,
      skipSaturdays,
      mandatoryRestDayOfWeek,
    });
    const resolvedDaysPerWeek = [1, 2, 3].includes(Number(storedState.partTimeDaysPerWeek))
      ? Number(storedState.partTimeDaysPerWeek)
      : null;

    if (resolvedDaysPerWeek) {
      nextDays = applyPartTimeDaysPerWeek(baseDays, resolvedDaysPerWeek);
    } else if (hadWorkedDays) {
      nextDays = projectCustomPartTimeWeekdays(baseDays, storedState.days, skipRestDays);
    } else {
      nextDays = clearAllDays(baseDays);
    }

    const workedCount = nextDays.filter((d) => d.worked !== false && getNetWorkedHours(d) > 0).length;
    partTimeUpdates = {
      partTimeDaysPerWeek: resolvedDaysPerWeek,
      manualWorkedDays: String(workedCount),
      monthlyWorkedDaysOverride: '',
    };
  } else {
    nextActivePreset =
      storedState.activePreset === null && hadWorkedDays
        ? 'morning'
        : storedState.activePreset === undefined
          ? 'morning'
          : storedState.activePreset;
    nextDays = buildDaysForPreset(nextStartDate, nextActivePreset, {
      periodType,
      skipRestDays,
      skipSaturdays,
      mandatoryRestDayOfWeek,
    });
  }

  return {
    state: {
      ...storedState,
      periodType,
      contractType,
      startDate: nextStartDate,
      activePreset: nextActivePreset,
      skipRestDays,
      skipSaturdays,
      mandatoryRestDayOfWeek,
      days: nextDays,
      salaryMonth: synced.salaryMonth,
      auxilioTransporte: synced.auxilioTransporte,
      dailySalary: synced.dailySalary,
      compensatorio: '0',
      novedades: { ...EMPTY_NOVEDADES },
      manualHours: { ...EMPTY_MANUAL_HOURS },
      savedAt: convertDate(today),
      ...partTimeUpdates,
    },
    rolledOverFromYear: storedLegal.requestedYear,
  };
}
