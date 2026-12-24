import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calculator, ArrowDown } from 'lucide-react';
import {
  getLegalValuesForDate,
  getInitialPeriodDate,
  getAdjacentPeriodDate,
  snapDateToPeriodStart,
  getDiasPeriodo,
  normalizePeriodType,
  calculatePayroll,
  getHorasOrdinariasDia,
  getNetWorkedHours,
  normalizeHalfHour,
  convertInputDate,
  applyRotational2x2x2,
  formatCOP,
} from './lib/payroll.js';
import {
  EMPTY_NOVEDADES,
  PRESET_DEFAULTS,
  buildDaysForPreset,
  serializeStateToParams,
  deserializeStateFromParams,
  saveStateToStorage,
  loadStateFromStorage,
} from './lib/storage.js';
import SalaryConfig from './components/SalaryConfig.jsx';
import ShiftPresets from './components/ShiftPresets.jsx';
import DayScheduleTable from './components/DayScheduleTable.jsx';
import PayslipCard from './components/PayslipCard.jsx';
import BenefitsAndCostCard from './components/BenefitsAndCostCard.jsx';

function clampNovedades(nov, maxDays) {
  let remaining = Math.max(0, maxDays);
  const next = {};
  for (const key of ['ausenciaNoRemunerada', 'incapacidadEps', 'incapacidadArl', 'vacaciones']) {
    const val = Math.max(0, Math.floor(Number(nov?.[key]) || 0));
    const clamped = Math.min(val, remaining);
    next[key] = clamped;
    remaining -= clamped;
  }
  return next;
}

function resolveInitialState() {
  if (typeof window !== 'undefined' && window.location.search) {
    const fromUrl = deserializeStateFromParams(window.location.search);
    if (fromUrl) return fromUrl;
  }

  const fromStorage = loadStateFromStorage();
  if (fromStorage) return fromStorage;

  const initialPeriod = 'quincenal';
  const initialDate = getInitialPeriodDate(new Date(), initialPeriod);
  const initialLegal = getLegalValuesForDate(convertInputDate(initialDate));
  return {
    periodType: initialPeriod,
    salaryMonth: String(initialLegal.smmlv),
    auxilioTransporte: String(initialLegal.auxilioTransporte),
    startDate: initialDate,
    skipRestDays: true,
    skipSaturdays: false,
    flexibleSchedule: false,
    activePreset: 'morning',
    days: buildDaysForPreset(initialDate, 'morning', {
      periodType: initialPeriod,
      skipRestDays: true,
      skipSaturdays: false,
    }),
    compensatorio: '0',
    compensatorioMode: 'habitual',
    novedades: { ...EMPTY_NOVEDADES },
  };
}

export default function App() {
  const initial = useMemo(() => resolveInitialState(), []);

  const [periodType, setPeriodType] = useState(normalizePeriodType(initial.periodType));
  const [salaryMonth, setSalaryMonth] = useState(initial.salaryMonth);
  const [auxilioTransporte, setAuxilioTransporte] = useState(initial.auxilioTransporte);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [skipRestDays, setSkipRestDays] = useState(initial.skipRestDays);
  const [skipSaturdays, setSkipSaturdays] = useState(initial.skipSaturdays);
  const [flexibleSchedule, setFlexibleSchedule] = useState(initial.flexibleSchedule);
  const [activePreset, setActivePreset] = useState(initial.activePreset);
  const [days, setDays] = useState(initial.days);
  const [compensatorio, setCompensatorio] = useState(initial.compensatorio);
  const [compensatorioMode, setCompensatorioMode] = useState(initial.compensatorioMode);
  const [novedades, setNovedades] = useState(initial.novedades || { ...EMPTY_NOVEDADES });

  const workWeekDays = skipSaturdays ? 5 : 6;

  useEffect(() => {
    saveStateToStorage({
      periodType,
      salaryMonth,
      auxilioTransporte,
      startDate,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      activePreset,
      days,
      compensatorio,
      compensatorioMode,
      novedades,
    });
  }, [
    periodType,
    salaryMonth,
    auxilioTransporte,
    startDate,
    skipRestDays,
    skipSaturdays,
    flexibleSchedule,
    activePreset,
    days,
    compensatorio,
    compensatorioMode,
    novedades,
  ]);

  const payroll = useMemo(() => {
    return calculatePayroll({
      salaryMonth: parseFloat(salaryMonth) || 0,
      auxilioTransporteMonth: parseFloat(auxilioTransporte) || 0,
      days,
      periodType,
      compensatorio: parseFloat(compensatorio) || 0,
      compensatorioMode,
      workWeekDays,
      flexibleSchedule: skipSaturdays && flexibleSchedule,
      novedades,
    });
  }, [
    salaryMonth,
    auxilioTransporte,
    days,
    periodType,
    compensatorio,
    compensatorioMode,
    workWeekDays,
    skipSaturdays,
    flexibleSchedule,
    novedades,
  ]);

  function applyPeriodAndDate(nextPeriod, nextDate) {
    if (!nextDate) return;
    const safePeriod = normalizePeriodType(nextPeriod);
    const nextMaxDays = getDiasPeriodo(convertInputDate(nextDate), safePeriod);
    setPeriodType(safePeriod);
    setStartDate(nextDate);
    setDays(
      buildDaysForPreset(nextDate, activePreset, {
        periodType: safePeriod,
        skipRestDays,
        skipSaturdays,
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
    if (preset.isRotational) {
      setActivePreset(preset.key);
      setSkipSaturdays(false);
      setFlexibleSchedule(false);
      setDays((prev) => applyRotational2x2x2(prev));
      setCompensatorio('0');
      return;
    }

    const nextSkipSaturdays = preset.forceSkipSaturdays ? true : skipSaturdays;
    const nextWorkWeekDays = nextSkipSaturdays ? 5 : 6;

    if (preset.forceSkipSaturdays && !skipSaturdays) {
      setSkipSaturdays(true);
    }
    setActivePreset(preset.key);

    setDays((prev) =>
      prev.map((day) => {
        const dateObj = convertInputDate(day.date);
        const defaultHours = getHorasOrdinariasDia(dateObj, nextWorkWeekDays, false);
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
      })
    );
    setCompensatorio('0');
  }

  function handleToggleSkipRestDays(checked) {
    setSkipRestDays(checked);
    setDays((prev) =>
      prev.map((day) => {
        if (!day.isRestDay) return day;
        const shouldRest = checked || (skipSaturdays && day.isSaturday);
        const updated = {
          ...day,
          worked: !shouldRest,
        };
        return {
          ...updated,
          numHours: getNetWorkedHours(updated),
        };
      })
    );
    if (checked) {
      setCompensatorio('0');
    }
  }

  function handleToggleSkipSaturdays(checked) {
    const nextWorkWeekDays = checked ? 5 : 6;
    setSkipSaturdays(checked);
    if (!checked) {
      setFlexibleSchedule(false);
    }

    const presetConfig = activePreset ? PRESET_DEFAULTS[activePreset] : null;
    const shouldClearOfficePreset = !checked && activePreset === 'office';
    if (shouldClearOfficePreset) {
      setActivePreset(null);
    }

    setDays((prev) =>
      prev.map((day) => {
        const dateObj = convertInputDate(day.date);
        const defaultHours = getHorasOrdinariasDia(dateObj, nextWorkWeekDays, false);

        let worked = day.worked;
        if (day.isSaturday) {
          const shouldRest = checked || (skipRestDays && day.isRestDay);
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
      })
    );
  }

  function handleClearAll() {
    setActivePreset(null);
    setDays((prev) => prev.map((day) => ({ ...day, worked: false, numHours: 0 })));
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
    setDays((prev) => {
      const source = prev[sourceIndex];
      if (!source) return prev;
      return prev.map((day) => {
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
    });
  }, []);

  const handleUpdateNovedad = useCallback((field, rawValue) => {
    const parsed = Math.max(0, Math.floor(Number(rawValue) || 0));
    setNovedades((prev) => ({ ...prev, [field]: parsed }));
  }, []);

  function handleGetShareUrl() {
    const query = serializeStateToParams({
      periodType,
      salaryMonth,
      auxilioTransporte,
      startDate,
      activePreset,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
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

  function handleScrollToPayslip() {
    const el = document.getElementById('payslip-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const endDate = days.length > 0 ? days[days.length - 1].date : startDate;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
              <Calculator className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Calculadora de Salario
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Colombia · Semanal, 10 días, quincenal y mensual · CST, Ley 2101 y Ley 2466
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-8">
        <div className="print-layout-reset grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="no-print lg:col-span-7 space-y-6">
            <SalaryConfig
              periodType={periodType}
              salaryMonth={salaryMonth}
              auxilioTransporte={auxilioTransporte}
              startDate={startDate}
              onPeriodTypeChange={handlePeriodTypeChange}
              onSalaryChange={setSalaryMonth}
              onAuxilioChange={setAuxilioTransporte}
              onStartDateChange={handleStartDateChange}
              onApplySmmlv={handleApplySmmlv}
              onQuickPeriod={handleQuickPeriod}
              onStepPeriod={handleStepPeriod}
              payroll={payroll}
            />

            <ShiftPresets
              periodType={periodType}
              skipRestDays={skipRestDays}
              skipSaturdays={skipSaturdays}
              flexibleSchedule={flexibleSchedule}
              ordinaryHoursPerDay={getHorasOrdinariasDia(
                convertInputDate(startDate),
                workWeekDays,
                false
              )}
              weeklyMaxHours={payroll.horasSemanales}
              activePreset={activePreset}
              onToggleSkipRestDays={handleToggleSkipRestDays}
              onToggleSkipSaturdays={handleToggleSkipSaturdays}
              onToggleFlexibleSchedule={setFlexibleSchedule}
              onApplyPreset={handleApplyPreset}
              onClearAll={handleClearAll}
            />

            <DayScheduleTable
              periodType={periodType}
              days={days}
              dayBreakdowns={payroll.dayBreakdowns}
              onUpdateDay={handleUpdateDay}
              onCopyDayToWorked={handleCopyDayToWorked}
              compensatorio={compensatorio}
              compensatorioMode={compensatorioMode}
              onCompensatorioChange={setCompensatorio}
              onCompensatorioModeChange={setCompensatorioMode}
              totalHorasDominicales={payroll.totalHorasDominicales}
              compensatorioError={payroll.compensatorioError}
              novedades={novedades}
              onUpdateNovedad={handleUpdateNovedad}
              novedadesError={payroll.novedadesError}
              diasPeriodo={payroll.diasPeriodo}
              overtimeDailyExceeded={payroll.overtimeDailyExceeded}
              overtimeWeeklyExceeded={payroll.overtimeWeeklyExceeded}
            />
          </div>

          <div className="print-layout-reset lg:col-span-5 lg:sticky lg:top-6">
            <PayslipCard
              payroll={payroll}
              startDate={startDate}
              endDate={endDate}
              days={days}
              onGetShareUrl={handleGetShareUrl}
            />
            <BenefitsAndCostCard payroll={payroll} />
          </div>
        </div>
      </main>

      <div
        role="region"
        aria-label="Resumen rápido de neto a pagar"
        className="no-print lg:hidden fixed inset-x-0 bottom-0 z-30 bg-slate-900/95 backdrop-blur-sm text-white border-t border-slate-700/80 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-lg"
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              Neto estimado
            </p>
            <p className="text-lg font-extrabold tabular-nums leading-tight truncate">
              {formatCOP(payroll.salarioTotal)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleScrollToPayslip}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold px-3.5 py-2.5 transition-colors cursor-pointer"
          >
            <span>Ver desprendible</span>
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <footer className="no-print border-t border-slate-200/80 bg-white mt-12 pb-20 lg:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            Cálculo estimado de carácter informativo. Incluye salud, pensión, fondo de solidaridad pensional, novedades y provisiones; no incluye retención en la fuente.
          </p>
          <a
            href="https://github.com/acamalvarez/calculadora-salario"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap"
          >
            Ver código en GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
