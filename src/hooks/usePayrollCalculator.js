import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ARL_RISK_RATES,
  EMPTY_MANUAL_HOURS,
  EMPTY_NOVEDADES,
  MANUAL_HOUR_KEYS,
  applyPartTimeDaysPerWeek,
  applyPresetToDays,
  buildDaysForPreset,
  calculateBenefitsAndEmployerCost,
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
  getLegalValuesForPeriod,
  getNetWorkedHours,
  normalizeContractType,
  normalizeInputMode,
  normalizeManualHours,
  normalizePeriodType,
  normalizeRestDayOfWeek,
  sanitizeManualHourInput,
  snapDateToPeriodStart,
  syncLegalWagesForYearChange,
  toggleRestDays,
  toggleSaturdays,
} from '../lib/payroll.js';
import {
  deserializeStateFromParams,
  loadStateFromStorage,
  reconcileStoredStateForDate,
  saveStateToStorage,
  serializeStateToParams,
} from '../lib/storage.js';
import { applyScenarioToPeriodDays } from '../lib/optimizer.js';
import { buildGuidedExampleState } from '../lib/guideExamples.js';

function normalizeEmployerSettings(state) {
  const rawRisk = state?.arlRiskClass;
  const arlRiskClass = ARL_RISK_RATES[rawRisk] ? Number(rawRisk) : 1;
  const exonerated = state?.exonerated !== undefined ? Boolean(state.exonerated) : true;
  const forceExtralegalAuxilio = Boolean(state?.forceExtralegalAuxilio);
  return { arlRiskClass, exonerated, forceExtralegalAuxilio };
}

function toManualHourInputMap(raw) {
  const normalized = normalizeManualHours(raw);
  const map = {};
  for (const key of MANUAL_HOUR_KEYS) {
    map[key] = normalized[key] > 0 ? formatHours(normalized[key]) : '';
  }
  return map;
}

function countWorkedDays(daysList) {
  return Array.isArray(daysList)
    ? daysList.filter((d) => d.worked !== false && getNetWorkedHours(d) > 0).length
    : 0;
}

function resolveInitialState() {
  if (typeof window !== 'undefined' && window.location.search) {
    const fromUrl = deserializeStateFromParams(window.location.search);
    if (fromUrl) {
      return {
        state: { ...fromUrl, ...normalizeEmployerSettings(fromUrl) },
        shouldPersistOnMount: false,
      };
    }
  }

  const fromStorage = loadStateFromStorage();
  if (fromStorage) {
    const { state: reconciled, rolledOverFromYear } = reconcileStoredStateForDate(
      fromStorage,
      new Date()
    );
    return {
      state: { ...reconciled, ...normalizeEmployerSettings(reconciled) },
      shouldPersistOnMount: rolledOverFromYear !== null,
    };
  }

  const initialPeriod = 'quincenal';
  const initialDate = getInitialPeriodDate(new Date(), initialPeriod);
  const initialLegal = getLegalValuesForPeriod(initialDate, initialPeriod);
  return {
    state: {
      periodType: initialPeriod,
      inputMode: 'daily',
      contractType: 'tiempo_completo',
      dailySalary: String(Math.round(initialLegal.smmlv / 30)),
      includeProportionalSundayRest: true,
      hasSubsidizedOrBeneficiaryHealth: true,
      monthlyWorkedDaysOverride: '',
      manualWorkedDays: '',
      partTimeDaysPerWeek: 1,
      manualHours: { ...EMPTY_MANUAL_HOURS },
      salaryMonth: String(initialLegal.smmlv),
      auxilioTransporte: String(initialLegal.auxilioTransporte),
      forceExtralegalAuxilio: false,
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
    },
    shouldPersistOnMount: false,
  };
}

export function usePayrollCalculator() {
  const initialBundle = useMemo(() => resolveInitialState(), []);
  const initial = initialBundle.state;

  const [periodType, setPeriodType] = useState(normalizePeriodType(initial.periodType));
  const [inputMode, setInputMode] = useState(normalizeInputMode(initial.inputMode));
  const [contractType, setContractType] = useState(normalizeContractType(initial.contractType));
  const [dailySalary, setDailySalary] = useState(initial.dailySalary ?? '');
  const [includeProportionalSundayRest, setIncludeProportionalSundayRest] = useState(
    initial.includeProportionalSundayRest !== undefined
      ? Boolean(initial.includeProportionalSundayRest)
      : true
  );
  const [hasSubsidizedOrBeneficiaryHealth, setHasSubsidizedOrBeneficiaryHealth] = useState(
    initial.hasSubsidizedOrBeneficiaryHealth !== undefined
      ? Boolean(initial.hasSubsidizedOrBeneficiaryHealth)
      : true
  );
  const [monthlyWorkedDaysOverride, setMonthlyWorkedDaysOverride] = useState(
    initial.monthlyWorkedDaysOverride ?? ''
  );
  const [manualWorkedDays, setManualWorkedDays] = useState(initial.manualWorkedDays ?? '');
  const [partTimeDaysPerWeek, setPartTimeDaysPerWeek] = useState(() =>
    initial.partTimeDaysPerWeek !== undefined && initial.partTimeDaysPerWeek !== null
      ? initial.partTimeDaysPerWeek
      : initial.contractType === 'por_dias'
        ? null
        : 1
  );
  const [manualHours, setManualHours] = useState(() => toManualHourInputMap(initial.manualHours));
  const [salaryMonth, setSalaryMonth] = useState(initial.salaryMonth);
  const [auxilioTransporte, setAuxilioTransporte] = useState(initial.auxilioTransporte);
  const [forceExtralegalAuxilio, setForceExtralegalAuxilio] = useState(
    Boolean(initial.forceExtralegalAuxilio)
  );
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
  const [exampleUndoSnapshot, setExampleUndoSnapshot] = useState(null);
  const [activeExampleMeta, setActiveExampleMeta] = useState(null);

  const workWeekDays = skipSaturdays ? 5 : 6;
  const normalizedManualHours = useMemo(() => normalizeManualHours(manualHours), [manualHours]);
  const initialSerializedRef = useRef(null);
  const shouldPersistOnMountRef = useRef(initialBundle.shouldPersistOnMount);
  const hasPersistedRef = useRef(false);

  useEffect(() => {
    const payload = {
      periodType,
      inputMode,
      contractType,
      dailySalary,
      includeProportionalSundayRest,
      hasSubsidizedOrBeneficiaryHealth,
      monthlyWorkedDaysOverride,
      manualWorkedDays,
      partTimeDaysPerWeek,
      manualHours: normalizedManualHours,
      salaryMonth,
      auxilioTransporte,
      forceExtralegalAuxilio,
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
    };

    if (!hasPersistedRef.current && !shouldPersistOnMountRef.current) {
      const serialized = JSON.stringify(payload);
      if (initialSerializedRef.current === null) {
        initialSerializedRef.current = serialized;
      }
      if (serialized === initialSerializedRef.current) {
        return;
      }
    }

    hasPersistedRef.current = true;
    shouldPersistOnMountRef.current = false;
    saveStateToStorage(payload);
  }, [
    periodType,
    inputMode,
    contractType,
    dailySalary,
    includeProportionalSundayRest,
    hasSubsidizedOrBeneficiaryHealth,
    monthlyWorkedDaysOverride,
    manualWorkedDays,
    partTimeDaysPerWeek,
    normalizedManualHours,
    salaryMonth,
    auxilioTransporte,
    forceExtralegalAuxilio,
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
      contractType,
      dailySalary: parseFloat(dailySalary) || 0,
      includeProportionalSundayRest,
      hasSubsidizedOrBeneficiaryHealth,
      monthlyWorkedDaysOverride,
      manualWorkedDays,
      startDate,
      compensatorio: parseFloat(compensatorio) || 0,
      compensatorioMode,
      workWeekDays,
      flexibleSchedule: skipSaturdays && flexibleSchedule,
      mandatoryRestDayOfWeek,
      novedades,
      forceExtralegalAuxilio,
    });
  }, [
    salaryMonth,
    auxilioTransporte,
    days,
    periodType,
    contractType,
    dailySalary,
    includeProportionalSundayRest,
    hasSubsidizedOrBeneficiaryHealth,
    monthlyWorkedDaysOverride,
    manualWorkedDays,
    startDate,
    compensatorio,
    compensatorioMode,
    workWeekDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    novedades,
    forceExtralegalAuxilio,
  ]);

  const payroll = useMemo(() => {
    if (inputMode === 'daily') return dailyPayrollPreview;
    return calculatePayroll({
      salaryMonth: parseFloat(salaryMonth) || 0,
      auxilioTransporteMonth: parseFloat(auxilioTransporte) || 0,
      days,
      periodType,
      inputMode: 'totals',
      contractType,
      dailySalary: parseFloat(dailySalary) || 0,
      includeProportionalSundayRest,
      hasSubsidizedOrBeneficiaryHealth,
      monthlyWorkedDaysOverride,
      manualWorkedDays,
      manualHours: normalizedManualHours,
      startDate,
      compensatorio: parseFloat(compensatorio) || 0,
      compensatorioMode,
      workWeekDays,
      flexibleSchedule: skipSaturdays && flexibleSchedule,
      mandatoryRestDayOfWeek,
      novedades,
      forceExtralegalAuxilio,
    });
  }, [
    inputMode,
    dailyPayrollPreview,
    salaryMonth,
    auxilioTransporte,
    days,
    periodType,
    contractType,
    dailySalary,
    includeProportionalSundayRest,
    hasSubsidizedOrBeneficiaryHealth,
    monthlyWorkedDaysOverride,
    manualWorkedDays,
    normalizedManualHours,
    startDate,
    compensatorio,
    compensatorioMode,
    workWeekDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    novedades,
    forceExtralegalAuxilio,
  ]);

  const employerSummary = useMemo(
    () => calculateBenefitsAndEmployerCost(payroll, { arlRiskClass, exonerated }),
    [payroll, arlRiskClass, exonerated]
  );

  const hasDailyExtraHours = useMemo(
    () => MANUAL_HOUR_KEYS.some((key) => (dailyPayrollPreview.sumTotalTipoHora[key] || 0) > 0),
    [dailyPayrollPreview.sumTotalTipoHora]
  );

  function applyPeriodAndDate(nextPeriod, nextDate, nextRestDay = mandatoryRestDayOfWeek) {
    if (!nextDate) return;
    const safePeriod = normalizePeriodType(nextPeriod);
    const safeRestDay = normalizeRestDayOfWeek(nextRestDay);
    const nextMaxDays = getDiasPeriodo(convertInputDate(nextDate), safePeriod);
    const prevLegal = getLegalValuesForPeriod(startDate, periodType);
    const nextLegal = getLegalValuesForPeriod(nextDate, safePeriod);
    const syncedWages = syncLegalWagesForYearChange({
      prevLegal,
      nextLegal,
      salaryMonth,
      auxilioTransporte,
      dailySalary,
    });
    if (syncedWages.changed) {
      if (syncedWages.salaryMonth !== salaryMonth) setSalaryMonth(syncedWages.salaryMonth);
      if (syncedWages.auxilioTransporte !== auxilioTransporte) {
        setAuxilioTransporte(syncedWages.auxilioTransporte);
      }
      if (syncedWages.dailySalary !== dailySalary) setDailySalary(syncedWages.dailySalary);
    }
    setPeriodType(safePeriod);
    setStartDate(nextDate);

    if (contractType === 'por_dias') {
      const baseDays = buildDaysForPreset(nextDate, null, {
        periodType: safePeriod,
        skipRestDays,
        skipSaturdays,
        mandatoryRestDayOfWeek: safeRestDay,
      });
      const nextDays = partTimeDaysPerWeek
        ? applyPartTimeDaysPerWeek(baseDays, partTimeDaysPerWeek)
        : clearAllDays(baseDays);
      setDays(nextDays);
      setMonthlyWorkedDaysOverride('');
      setManualWorkedDays((prev) => {
        if (prev === '') return String(countWorkedDays(nextDays));
        const clamped = Math.max(0, Math.min(nextMaxDays, Math.floor(Number(prev) || 0)));
        return String(clamped);
      });
    } else {
      setDays(
        buildDaysForPreset(nextDate, activePreset, {
          periodType: safePeriod,
          skipRestDays,
          skipSaturdays,
          mandatoryRestDayOfWeek: safeRestDay,
        })
      );
    }

    setCompensatorio('0');
    setNovedades((prev) => clampNovedades(prev, nextMaxDays));
  }

  function handleContractTypeChange(nextRawType, { preserveDays = false } = {}) {
    const nextType = normalizeContractType(nextRawType);
    if (nextType === contractType) return;
    setContractType(nextType);
    setMonthlyWorkedDaysOverride('');

    if (nextType === 'por_dias') {
      if (!dailySalary || parseFloat(dailySalary) <= 0) {
        setDailySalary(String(Math.round(payroll.smmlv / 30)));
      }
      if (preserveDays) {
        setPartTimeDaysPerWeek(null);
        setManualWorkedDays(String(countWorkedDays(days)));
      } else {
        const nextDays = applyPartTimeDaysPerWeek(days, 1);
        setPartTimeDaysPerWeek(1);
        setDays(nextDays);
        setManualWorkedDays(String(countWorkedDays(nextDays)));
      }
      setCompensatorio('0');
    } else {
      setActivePreset((prev) => (prev === null ? 'morning' : prev));
      setDays(
        buildDaysForPreset(startDate, activePreset || 'morning', {
          periodType,
          skipRestDays,
          skipSaturdays,
          mandatoryRestDayOfWeek,
        })
      );
    }
  }

  function handleApplyPartTimePreset(daysPerWeek) {
    const next = applyPartTimeDaysPerWeek(days, daysPerWeek);
    setPartTimeDaysPerWeek(daysPerWeek);
    setMonthlyWorkedDaysOverride('');
    setDays(next);
    setManualWorkedDays(String(countWorkedDays(next)));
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
    if (contractType === 'por_dias') {
      setDailySalary(String(Math.round(payroll.smmlv / 30)));
    } else {
      setSalaryMonth(String(payroll.smmlv));
    }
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
    setPartTimeDaysPerWeek(null);
    setManualWorkedDays('0');
    setMonthlyWorkedDaysOverride('');
    setDays((prev) => clearAllDays(prev));
    setCompensatorio('0');
  }

  const handleUpdateDay = useCallback((index, field, value) => {
    if (field === 'worked') {
      setPartTimeDaysPerWeek(null);
    }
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
      if (safeMode === 'totals' && contractType === 'por_dias' && manualWorkedDays === '') {
        setManualWorkedDays(String(countWorkedDays(days)));
      }
      const targetDominicales =
        safeMode === 'daily'
          ? dailyPayrollPreview.totalHorasDominicales
          : normalizedManualHours.dominical_diurna + normalizedManualHours.dominical_nocturna;
      if ((parseFloat(compensatorio) || 0) > targetDominicales) {
        setCompensatorio('0');
      }
      setInputMode(safeMode);
    },
    [
      inputMode,
      contractType,
      manualWorkedDays,
      days,
      dailyPayrollPreview.totalHorasDominicales,
      normalizedManualHours,
      compensatorio,
    ]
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
      contractType,
      dailySalary,
      includeProportionalSundayRest,
      hasSubsidizedOrBeneficiaryHealth,
      monthlyWorkedDaysOverride,
      manualWorkedDays,
      manualHours: normalizedManualHours,
      salaryMonth,
      auxilioTransporte,
      forceExtralegalAuxilio,
      startDate,
      activePreset,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
      compensatorio,
      compensatorioMode,
      novedades,
      arlRiskClass,
      exonerated,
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
    const prevLegal = getLegalValuesForPeriod(startDate, periodType);
    const nextLegal = getLegalValuesForPeriod(targetStartDate, 'mensual');
    const syncedWages = syncLegalWagesForYearChange({
      prevLegal,
      nextLegal,
      salaryMonth,
      auxilioTransporte,
      dailySalary,
    });
    if (syncedWages.changed) {
      if (syncedWages.salaryMonth !== salaryMonth) setSalaryMonth(syncedWages.salaryMonth);
      if (syncedWages.auxilioTransporte !== auxilioTransporte) {
        setAuxilioTransporte(syncedWages.auxilioTransporte);
      }
      if (syncedWages.dailySalary !== dailySalary) setDailySalary(syncedWages.dailySalary);
    }
    const applied = applyScenarioToPeriodDays(targetStartDate, 'mensual', scenarioB);
    setContractType('tiempo_completo');
    setMonthlyWorkedDaysOverride('');
    setInputMode('daily');
    setPeriodType('mensual');
    setStartDate(targetStartDate);
    setActivePreset(applied.activePreset);
    setSkipRestDays(applied.skipRestDays);
    setSkipSaturdays(applied.skipSaturdays);
    setFlexibleSchedule(applied.flexibleSchedule);
    setMandatoryRestDayOfWeek(applied.mandatoryRestDayOfWeek);
    setDays(applied.days);
    setCompensatorio(applied.compensatorio > 0 ? formatHours(applied.compensatorio) : '0');
    setCompensatorioMode(applied.compensatorioMode || 'habitual');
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

  function applyCalculatorSnapshot(snapshot, { rawManualHours = false } = {}) {
    setPeriodType(normalizePeriodType(snapshot.periodType));
    setInputMode(normalizeInputMode(snapshot.inputMode));
    setContractType(normalizeContractType(snapshot.contractType));
    setDailySalary(snapshot.dailySalary ?? '');
    setIncludeProportionalSundayRest(Boolean(snapshot.includeProportionalSundayRest));
    setHasSubsidizedOrBeneficiaryHealth(Boolean(snapshot.hasSubsidizedOrBeneficiaryHealth));
    setMonthlyWorkedDaysOverride(snapshot.monthlyWorkedDaysOverride ?? '');
    setManualWorkedDays(snapshot.manualWorkedDays ?? '');
    setPartTimeDaysPerWeek(snapshot.partTimeDaysPerWeek ?? null);
    setManualHours(
      rawManualHours ? { ...snapshot.manualHours } : toManualHourInputMap(snapshot.manualHours)
    );
    setSalaryMonth(snapshot.salaryMonth);
    setAuxilioTransporte(snapshot.auxilioTransporte);
    setForceExtralegalAuxilio(Boolean(snapshot.forceExtralegalAuxilio));
    setStartDate(snapshot.startDate);
    setSkipRestDays(Boolean(snapshot.skipRestDays));
    setSkipSaturdays(Boolean(snapshot.skipSaturdays));
    setFlexibleSchedule(Boolean(snapshot.flexibleSchedule));
    setMandatoryRestDayOfWeek(normalizeRestDayOfWeek(snapshot.mandatoryRestDayOfWeek ?? 0));
    setActivePreset(snapshot.activePreset ?? null);
    setDays(snapshot.days.map((d) => ({ ...d })));
    setCompensatorio(snapshot.compensatorio ?? '0');
    setCompensatorioMode(snapshot.compensatorioMode === 'ocasional' ? 'ocasional' : 'habitual');
    setNovedades({ ...EMPTY_NOVEDADES, ...(snapshot.novedades || {}) });
  }

  function handleLoadGuidedExample(exampleId) {
    const built = buildGuidedExampleState(exampleId, new Date());
    if (!built || built.targetTab !== 'calculator' || !built.state) return null;
    if (!exampleUndoSnapshot) {
      setExampleUndoSnapshot({
        periodType,
        inputMode,
        contractType,
        dailySalary,
        includeProportionalSundayRest,
        hasSubsidizedOrBeneficiaryHealth,
        monthlyWorkedDaysOverride,
        manualWorkedDays,
        partTimeDaysPerWeek,
        manualHours: { ...manualHours },
        salaryMonth,
        auxilioTransporte,
        forceExtralegalAuxilio,
        startDate,
        skipRestDays,
        skipSaturdays,
        flexibleSchedule,
        mandatoryRestDayOfWeek,
        activePreset,
        days: days.map((d) => ({ ...d })),
        compensatorio,
        compensatorioMode,
        novedades: { ...novedades },
      });
    }
    applyCalculatorSnapshot(built.state);
    setActiveExampleMeta({ id: built.meta.id, title: built.meta.title });
    return built;
  }

  function handleUndoGuidedExample() {
    if (!exampleUndoSnapshot) return;
    applyCalculatorSnapshot(exampleUndoSnapshot, { rawManualHours: true });
    setExampleUndoSnapshot(null);
    setActiveExampleMeta(null);
  }

  function handleDismissExampleBanner() {
    setExampleUndoSnapshot(null);
    setActiveExampleMeta(null);
  }

  const endDate = days.length > 0 ? days[days.length - 1].date : startDate;
  const ordinaryHoursPerDay =
    contractType === 'por_dias'
      ? 8
      : getHorasOrdinariasDia(
          convertInputDate(startDate),
          workWeekDays,
          skipSaturdays && flexibleSchedule
        );

  return {
    periodType,
    inputMode,
    contractType,
    dailySalary,
    includeProportionalSundayRest,
    hasSubsidizedOrBeneficiaryHealth,
    monthlyWorkedDaysOverride,
    manualWorkedDays,
    partTimeDaysPerWeek,
    manualHours,
    hasDailyExtraHours,
    salaryMonth,
    auxilioTransporte,
    forceExtralegalAuxilio,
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
    activeExampleMeta,
    canUndoExample: Boolean(exampleUndoSnapshot),
    ordinaryHoursPerDay,
    payroll,
    employerSummary,
    setSalaryMonth,
    setDailySalary,
    setIncludeProportionalSundayRest,
    setHasSubsidizedOrBeneficiaryHealth,
    setMonthlyWorkedDaysOverride,
    setManualWorkedDays,
    setAuxilioTransporte,
    setForceExtralegalAuxilio,
    setFlexibleSchedule,
    setCompensatorio,
    setCompensatorioMode,
    setArlRiskClass,
    setExonerated,
    handleContractTypeChange,
    handleApplyPartTimePreset,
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
    handleLoadGuidedExample,
    handleUndoGuidedExample,
    handleDismissExampleBanner,
  };
}
