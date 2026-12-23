import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import {
  getLegalValuesForDate,
  getInitialQuincenaDate,
  buildInitialDays,
  calculatePayroll,
  getHorasOrdinariasDia,
  getNetWorkedHours,
  normalizeHalfHour,
  convertInputDate,
} from './lib/payroll.js';
import SalaryConfig from './components/SalaryConfig.jsx';
import ShiftPresets from './components/ShiftPresets.jsx';
import DayScheduleTable from './components/DayScheduleTable.jsx';
import PayslipCard from './components/PayslipCard.jsx';

const PRESET_DEFAULTS = {
  office: { startHour: 8, endHour: 17, lunchHours: 1 },
  morning: { startHour: 6, endHour: null, lunchHours: 0 },
  afternoon: { startHour: 14, endHour: null, lunchHours: 0 },
  night: { startHour: 22, endHour: null, lunchHours: 0 },
};

export default function App() {
  const initialDate = useMemo(() => getInitialQuincenaDate(), []);
  const initialLegal = useMemo(
    () => getLegalValuesForDate(convertInputDate(initialDate)),
    [initialDate]
  );

  const [salaryMonth, setSalaryMonth] = useState(String(initialLegal.smmlv));
  const [auxilioTransporte, setAuxilioTransporte] = useState(String(initialLegal.auxilioTransporte));
  const [startDate, setStartDate] = useState(initialDate);
  const [skipRestDays, setSkipRestDays] = useState(true);
  const [skipSaturdays, setSkipSaturdays] = useState(false);
  const [flexibleSchedule, setFlexibleSchedule] = useState(false);
  const [activePreset, setActivePreset] = useState('morning');
  const [days, setDays] = useState(() =>
    buildInitialDays(initialDate, {
      skipSundaysAndHolidays: true,
      skipSaturdays: false,
      startHour: 6,
      lunchHours: 0,
    })
  );
  const [compensatorio, setCompensatorio] = useState('0');
  const [compensatorioMode, setCompensatorioMode] = useState('habitual');

  const workWeekDays = skipSaturdays ? 5 : 6;

  const payroll = useMemo(() => {
    return calculatePayroll({
      salaryMonth: parseFloat(salaryMonth) || 0,
      auxilioTransporteMonth: parseFloat(auxilioTransporte) || 0,
      days,
      compensatorio: parseFloat(compensatorio) || 0,
      compensatorioMode,
      workWeekDays,
      flexibleSchedule: skipSaturdays && flexibleSchedule,
    });
  }, [
    salaryMonth,
    auxilioTransporte,
    days,
    compensatorio,
    compensatorioMode,
    workWeekDays,
    skipSaturdays,
    flexibleSchedule,
  ]);

  function handleStartDateChange(newDate) {
    if (!newDate) return;
    setStartDate(newDate);
    if (activePreset === null) {
      setDays(
        buildInitialDays(newDate, {
          skipSundaysAndHolidays: skipRestDays,
          skipSaturdays,
          startHour: 6,
          lunchHours: 0,
          numHours: 0,
        })
      );
    } else {
      const presetConfig = PRESET_DEFAULTS[activePreset] || PRESET_DEFAULTS.morning;
      setDays(
        buildInitialDays(newDate, {
          skipSundaysAndHolidays: skipRestDays,
          skipSaturdays,
          startHour: presetConfig.startHour,
          endHour: presetConfig.endHour,
          lunchHours: presetConfig.lunchHours,
        })
      );
    }
    setCompensatorio('0');
  }

  function handleQuickQuincena(targetDay) {
    const base = startDate ? convertInputDate(startDate) : new Date();
    const year = base.getFullYear();
    const month = String(base.getMonth() + 1).padStart(2, '0');
    const dayStr = targetDay === 1 ? '01' : '16';
    handleStartDateChange(`${year}-${month}-${dayStr}`);
  }

  function handleApplySmmlv() {
    setSalaryMonth(String(payroll.smmlv));
    setAuxilioTransporte(String(payroll.auxilioTransporteLegal));
  }

  function handleApplyPreset(preset) {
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

  function handleUpdateDay(index, field, value) {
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
                Calculadora de Salario Quincenal
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Colombia · Código Sustantivo del Trabajo, Ley 2101 de 2021 y Ley 2466 de 2025
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="no-print lg:col-span-7 space-y-6">
            <SalaryConfig
              salaryMonth={salaryMonth}
              auxilioTransporte={auxilioTransporte}
              startDate={startDate}
              onSalaryChange={setSalaryMonth}
              onAuxilioChange={setAuxilioTransporte}
              onStartDateChange={handleStartDateChange}
              onApplySmmlv={handleApplySmmlv}
              onQuickQuincena={handleQuickQuincena}
              payroll={payroll}
            />

            <ShiftPresets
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
              days={days}
              onUpdateDay={handleUpdateDay}
              compensatorio={compensatorio}
              compensatorioMode={compensatorioMode}
              onCompensatorioChange={setCompensatorio}
              onCompensatorioModeChange={setCompensatorioMode}
              totalHorasDominicales={payroll.totalHorasDominicales}
              compensatorioError={payroll.compensatorioError}
              overtimeDailyExceeded={payroll.overtimeDailyExceeded}
              overtimeWeeklyExceeded={payroll.overtimeWeeklyExceeded}
            />
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-6">
            <PayslipCard
              payroll={payroll}
              startDate={startDate}
              endDate={endDate}
            />
          </div>
        </div>
      </main>

      <footer className="no-print border-t border-slate-200/80 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            Cálculo estimado de carácter informativo. Incluye salud, pensión y fondo de solidaridad pensional; no incluye retención en la fuente ni novedades adicionales.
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
