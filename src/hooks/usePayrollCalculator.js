import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ARL_RISK_RATES,
  EMPTY_MANUAL_HOURS,
  EMPTY_NOVEDADES,
  MANUAL_HOUR_KEYS,
  applyPresetToDays,
  buildDaysForPreset,
  calculatePayroll,
  clampNovedades,
  clearAllDays,
  convertInputDate,
  copyDayScheduleToWorked,
  formatHours,
  getAdjacentPeriodDate,
  getDiasPeriodo,
  getHorasOrdinariasDia,
  getInitialPeriodDate,
  getLegalValuesForDate,
  getNetWorkedHours,
  normalizeInputMode,
  normalizeManualHours,
  normalizePeriodType,
  normalizeRestDayOfWeek,
  sanitizeManualHourInput,
  snapDateToPeriodStart,
  toggleRestDays,
  toggleSaturdays,
} from '../lib/payroll.js';
import {
  deserializeStateFromParams,
  loadStateFromStorage,
  saveStateToStorage,
  serializeStateToParams,
} from '../lib/storage.js';
import { applyScenarioToPeriodDays } from '../lib/optimizer.js';

function normalizeEmployerSettings(state) {
  const rawRisk = state?.arlRiskClass;
  const arlRiskClass = ARL_RISK_RATES[rawRisk] ? Number(rawRisk) : 1;
  const exonerated = state?.exonerated !== undefined ? Boolean(state.exonerated) : true;
  return { arlRiskClass, exonerated };
}

function toManualHourInputMap(raw) {
  const normalized = normalizeManualHours(raw);
  const map = {};
  for (const key of MANUAL_HOUR_KEYS) {
    map[key] = normalized[key] > 0 ? formatHours(normalized[key]) : '';
  }
  return map;
}

function resolveInitialState() {
  if (typeof window !== 'undefined' && window.location.search) {
    const fromUrl = deserializeStateFromParams(window.location.search);
    if (fromUrl) {
      return { ...fromUrl, ...normalizeEmployerSettings(fromUrl) };
    }
  }

  const fromStorage = loadStateFromStorage();
  if (fromStorage) {
    return { ...fromStorage, ...normalizeEmployerSettings(fromStorage) };
  }

  const initialPeriod = 'quincenal';
  const initialDate = getInitialPeriodDate(new Date(), initialPeriod);
  const initialLegal = getLegalValuesForDate(convertInputDate(initialDate));
  return {
    periodType: initialPeriod,
    inputMode: 'daily',
    manualHours: { ...EMPTY_MANUAL_HOURS },
    salaryMonth: String(initialLegal.smmlv),
    auxilioTransporte: String(initialLegal.auxilioTransporte),
    startDate: initialDate,
    skipRestDays: true,
    skipSaturdays: false,
    flexibleSchedule: false,
    mandatoryRestDayOfWeek: 0,
    activePreset: 'morning',
    days: buildDaysForPreset(initialDate, 'morning', {
      periodType: initialPeriod,
      skipRestDays: true,
      skipSaturdays: false,
      mandatoryRestDayOfWeek: 0,
    }),
    compensatorio: '0',
    compensatorioMode: 'habitual',
    novedades: { ...EMPTY_NOVEDADES },
    arlRiskClass: 1,
    exonerated: true,
  };
}

export function usePayrollCalculator() {
  const initial = useMemo(() => resolveInitialState(), []);

  const [periodType, setPeriodType] = useState(normalizePeriodType(initial.periodType));
  const [inputMode, setInputMode] = useState(normalizeInputMode(initial.inputMode));
  const [manualHours, setManualHours] = useState(() => toManualHourInputMap(initial.manualHours));
  const [salaryMonth, setSalaryMonth] = useState(initial.salaryMonth);
  const [auxilioTransporte, setAuxilioTransporte] = useState(initial.auxilioTransporte);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [skipRestDays, setSkipRestDays] = useState(initial.skipRestDays);
  const [skipSaturdays, setSkipSaturdays] = useState(initial.skipSaturdays);
  const [flexibleSchedule, setFlexibleSchedule] = useState(initial.flexibleSchedule);
  const [mandatoryRestDayOfWeek, setMandatoryRestDayOfWeek] = useState(
    normalizeRestDayOfWeek(initial.mandatoryRestDayOfWeek ?? 0)
  );
  const [activePreset, setActivePreset] = useState(initial.activePreset);
  const [days, setDays] = useState(initial.days);
  const [compensatorio, setCompensatorio] = useState(initial.compensatorio);
  const [compensatorioMode, setCompensatorioMode] = useState(initial.compensatorioMode);
  const [novedades, setNovedades] = useState(initial.novedades || { ...EMPTY_NOVEDADES });
  const [arlRiskClass, setArlRiskClass] = useState(initial.arlRiskClass);
  const [exonerated, setExonerated] = useState(initial.exonerated);

  const workWeekDays = skipSaturdays ? 5 : 6;
  const normalizedManualHours = useMemo(() => normalizeManualHours(manualHours), [manualHours]);

  useEffect(() => {
    saveStateToStorage({
      periodType,
      inputMode,
      manualHours: normalizedManualHours,
      salaryMonth,
      auxilioTransporte,
      startDate,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
      activePreset,
      days,
      compensatorio,
      compensatorioMode,
      novedades,
      arlRiskClass,
      exonerated,
    });
  }, [
    periodType,
    inputMode,
    normalizedManualHours,
    salaryMonth,
    auxilioTransporte,
    startDate,
    skipRestDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    activePreset,
    days,
    compensatorio,
    compensatorioMode,
    novedades,
    arlRiskClass,
    exonerated,
  ]);

  const dailyPayrollPreview = useMemo(() => {
    return calculatePayroll({
      salaryMonth: parseFloat(salaryMonth) || 0,
      auxilioTransporteMonth: parseFloat(auxilioTransporte) || 0,
      days,
      periodType,
      inputMode: 'daily',
      startDate,
      compensatorio: parseFloat(compensatorio) || 0,
      compensatorioMode,
      workWeekDays,
      flexibleSchedule: skipSaturdays && flexibleSchedule,
      mandatoryRestDayOfWeek,
      novedades,
    });
  }, [
    salaryMonth,
    auxilioTransporte,
    days,
    periodType,
    startDate,
    compensatorio,
    compensatorioMode,
    workWeekDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    novedades,
  ]);

  const payroll = useMemo(() => {
    if (inputMode === 'daily') return dailyPayrollPreview;
    return calculatePayroll({
      salaryMonth: parseFloat(salaryMonth) || 0,
      auxilioTransporteMonth: parseFloat(auxilioTransporte) || 0,
      days,
      periodType,
      inputMode: 'totals',
      manualHours: normalizedManualHours,
      startDate,
      compensatorio: parseFloat(compensatorio) || 0,
      compensatorioMode,
      workWeekDays,
      flexibleSchedule: skipSaturdays && flexibleSchedule,
      mandatoryRestDayOfWeek,
      novedades,
    });
  }, [
    inputMode,
    dailyPayrollPreview,
    salaryMonth,
    auxilioTransporte,
    days,
    periodType,
    normalizedManualHours,
    startDate,
    compensatorio,
    compensatorioMode,
    workWeekDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    novedades,
  ]);

  const hasDailyExtraHours = useMemo(
    () => MANUAL_HOUR_KEYS.some((key) => (dailyPayrollPreview.sumTotalTipoHora[key] || 0) > 0),
    [dailyPayrollPreview.sumTotalTipoHora]
  );

  function applyPeriodAndDate(nextPeriod, nextDate, nextRestDay = mandatoryRestDayOfWeek) {
    if (!nextDate) return;
    const safePeriod = normalizePeriodType(nextPeriod);
    const safeRestDay = normalizeRestDayOfWeek(nextRestDay);
    const nextMaxDays = getDiasPeriodo(convertInputDate(nextDate), safePeriod);
    setPeriodType(safePeriod);
    setStartDate(nextDate);
    setDays(
      buildDaysForPreset(nextDate, activePreset, {
        periodType: safePeriod,
        skipRestDays,
        skipSaturdays,
        mandatoryRestDayOfWeek: safeRestDay,
      })
    );
    setCompensatorio('0');
    setNovedades((prev) => clampNovedades(prev, nextMaxDays));
  }

  function handlePeriodTypeChange(nextRawPeriod) {
    const nextPeriod = normalizePeriodType(nextRawPeriod);
    if (nextPeriod === periodType) return;
    const snappedDate = snapDateToPeriodStart(startDate, nextPeriod);
    applyPeriodAndDate(nextPeriod, snappedDate);
  }

  function handleStartDateChange(newDate) {
    if (!newDate) return;
    applyPeriodAndDate(periodType, newDate);
  }

  function handleQuickPeriod(action) {
    if (periodType === 'semanal') {
      const target =
        action === 'align_monday'
          ? snapDateToPeriodStart(startDate, 'semanal')
          : getInitialPeriodDate(new Date(), 'semanal');
      handleStartDateChange(target);
      return;
    }

    if (periodType === 'mensual') {
      const target =
        action === 'first_of_month'
          ? snapDateToPeriodStart(startDate, 'mensual')
          : getInitialPeriodDate(new Date(), 'mensual');
      handleStartDateChange(target);
      return;
    }

    const base = startDate ? convertInputDate(startDate) : new Date();
    const year = base.getFullYear();
    const month = String(base.getMonth() + 1).padStart(2, '0');
    const dayStr = String(Number(action) || 1).padStart(2, '0');
    handleStartDateChange(`${year}-${month}-${dayStr}`);
  }

  function handleStepPeriod(direction) {
    handleStartDateChange(getAdjacentPeriodDate(startDate, direction, periodType));
  }

  function handleApplySmmlv() {
    setSalaryMonth(String(payroll.smmlv));
    setAuxilioTransporte(String(payroll.auxilioTransporteLegal));
  }

  function handleApplyPreset(preset) {
    setActivePreset(preset.key);
    if (preset.isRotational) {
      setSkipSaturdays(false);
      setFlexibleSchedule(false);
    } else if (preset.forceSkipSaturdays && !skipSaturdays) {
      setSkipSaturdays(true);
    }
    setDays((prev) => applyPresetToDays(prev, preset, { skipRestDays, skipSaturdays }));
    setCompensatorio('0');
  }

  function handleToggleSkipRestDays(checked) {
    setSkipRestDays(checked);
    setDays((prev) => toggleRestDays(prev, checked, { skipSaturdays }));
    if (checked) {
      setCompensatorio('0');
    }
  }

  function handleToggleSkipSaturdays(checked) {
    setSkipSaturdays(checked);
    if (!checked) {
      setFlexibleSchedule(false);
    }
    if (!checked && activePreset === 'office') {
      setActivePreset(null);
    }
    setDays((prev) => toggleSaturdays(prev, checked, { skipRestDays, activePreset }));
  }

  function handleClearAll() {
    setActivePreset(null);
    setDays((prev) => clearAllDays(prev));
    setCompensatorio('0');
  }

  const handleUpdateDay = useCallback((index, field, value) => {
    setDays((prev) =>
      prev.map((day, i) => {
        if (i !== index) return day;
        const updated = { ...day, [field]: value };
        return {
          ...updated,
          numHours: getNetWorkedHours(updated),
        };
      })
    );
  }, []);

  const handleCopyDayToWorked = useCallback((sourceIndex) => {
    setDays((prev) => copyDayScheduleToWorked(prev, sourceIndex));
  }, []);

  const handleUpdateNovedad = useCallback((field, rawValue) => {
    const parsed = Math.max(0, Math.floor(Number(rawValue) || 0));
    setNovedades((prev) => ({ ...prev, [field]: parsed }));
  }, []);

  const handleInputModeChange = useCallback(
    (nextMode) => {
      const safeMode = normalizeInputMode(nextMode);
      if (safeMode === inputMode) return;
      const targetDominicales =
        safeMode === 'daily'
          ? dailyPayrollPreview.totalHorasDominicales
          : normalizedManualHours.dominical_diurna + normalizedManualHours.dominical_nocturna;
      if ((parseFloat(compensatorio) || 0) > targetDominicales) {
        setCompensatorio('0');
      }
      setInputMode(safeMode);
    },
    [inputMode, dailyPayrollPreview.totalHorasDominicales, normalizedManualHours, compensatorio]
  );

  const handleUpdateManualHour = useCallback((key, rawValue) => {
    if (!MANUAL_HOUR_KEYS.includes(key)) return;
    const sanitized = sanitizeManualHourInput(rawValue);
    setManualHours((prev) => ({ ...prev, [key]: sanitized }));
  }, []);

  const handleClearManualHours = useCallback(() => {
    const empty = {};
    for (const key of MANUAL_HOUR_KEYS) {
      empty[key] = '';
    }
    setManualHours(empty);
    setCompensatorio('0');
  }, []);

  const handleImportDailyToManualHours = useCallback(() => {
    const next = {};
    for (const key of MANUAL_HOUR_KEYS) {
      const val = dailyPayrollPreview.sumTotalTipoHora[key] || 0;
      next[key] = val > 0 ? formatHours(val) : '';
    }
    setManualHours(next);
  }, [dailyPayrollPreview.sumTotalTipoHora]);

  function handleGetShareUrl() {
    const query = serializeStateToParams({
      periodType,
      inputMode,
      manualHours: normalizedManualHours,
      salaryMonth,
      auxilioTransporte,
      startDate,
      activePreset,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
      compensatorio,
      compensatorioMode,
      novedades,
      days,
    });
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : '';
    return query ? `${base}?${query}` : base;
  }

  function handleApplyOptimizerScenario(scenarioB, targetYearMonth) {
    const targetStartDate = `${targetYearMonth}-01`;
    const applied = applyScenarioToPeriodDays(targetStartDate, 'mensual', scenarioB);
    setInputMode('daily');
    setPeriodType('mensual');
    setStartDate(targetStartDate);
    setActivePreset(applied.activePreset);
    setSkipRestDays(applied.skipRestDays);
    setSkipSaturdays(applied.skipSaturdays);
    setFlexibleSchedule(applied.flexibleSchedule);
    setMandatoryRestDayOfWeek(applied.mandatoryRestDayOfWeek);
    setDays(applied.days);
    setCompensatorio('0');
    setNovedades({ ...EMPTY_NOVEDADES });
  }

  function handleResetRestDayToSunday() {
    setMandatoryRestDayOfWeek(0);
    setDays(
      buildDaysForPreset(startDate, activePreset, {
        periodType,
        skipRestDays,
        skipSaturdays,
        mandatoryRestDayOfWeek: 0,
      })
    );
    setCompensatorio('0');
  }

  const endDate = days.length > 0 ? days[days.length - 1].date : startDate;
  const ordinaryHoursPerDay = getHorasOrdinariasDia(
    convertInputDate(startDate),
    workWeekDays,
    false
  );

  return {
    periodType,
    inputMode,
    manualHours,
    hasDailyExtraHours,
    salaryMonth,
    auxilioTransporte,
    startDate,
    endDate,
    skipRestDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    activePreset,
    days,
    compensatorio,
    compensatorioMode,
    novedades,
    arlRiskClass,
    exonerated,
    ordinaryHoursPerDay,
    payroll,
    setSalaryMonth,
    setAuxilioTransporte,
    setFlexibleSchedule,
    setCompensatorio,
    setCompensatorioMode,
    setArlRiskClass,
    setExonerated,
    handlePeriodTypeChange,
    handleInputModeChange,
    handleUpdateManualHour,
    handleClearManualHours,
    handleImportDailyToManualHours,
    handleStartDateChange,
    handleQuickPeriod,
    handleStepPeriod,
    handleApplySmmlv,
    handleApplyPreset,
    handleToggleSkipRestDays,
    handleToggleSkipSaturdays,
    handleClearAll,
    handleUpdateDay,
    handleCopyDayToWorked,
    handleUpdateNovedad,
    handleGetShareUrl,
    handleApplyOptimizerScenario,
    handleResetRestDayToSunday,
  };
}
