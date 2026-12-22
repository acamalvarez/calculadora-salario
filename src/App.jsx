import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import {
  SMMLV_2026,
  AUXILIO_TRANSPORTE_2026,
  getInitialQuincenaDate,
  buildInitialDays,
  calculatePayroll,
  getHorasOrdinariasDia,
  convertInputDate,
} from './lib/payroll.js';
import SalaryConfig from './components/SalaryConfig.jsx';
import ShiftPresets from './components/ShiftPresets.jsx';
import DayScheduleTable from './components/DayScheduleTable.jsx';
import PayslipCard from './components/PayslipCard.jsx';

export default function App() {
  const initialDate = useMemo(() => getInitialQuincenaDate(), []);

  const [salaryMonth, setSalaryMonth] = useState(String(SMMLV_2026));
  const [auxilioTransporte, setAuxilioTransporte] = useState(String(AUXILIO_TRANSPORTE_2026));
  const [startDate, setStartDate] = useState(initialDate);
  const [skipRestDays, setSkipRestDays] = useState(true);
  const [days, setDays] = useState(() =>
    buildInitialDays(initialDate, { skipSundaysAndHolidays: true, startHour: 6 })
  );
  const [compensatorio, setCompensatorio] = useState('0');

  const payroll = useMemo(() => {
    return calculatePayroll({
      salaryMonth: parseFloat(salaryMonth) || 0,
      auxilioTransporteMonth: parseFloat(auxilioTransporte) || 0,
      days,
      compensatorio: parseFloat(compensatorio) || 0,
    });
  }, [salaryMonth, auxilioTransporte, days, compensatorio]);

  function handleStartDateChange(newDate) {
    if (!newDate) return;
    setStartDate(newDate);
    setDays(buildInitialDays(newDate, { skipSundaysAndHolidays: skipRestDays, startHour: 6 }));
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
    setSalaryMonth(String(SMMLV_2026));
    setAuxilioTransporte(String(AUXILIO_TRANSPORTE_2026));
  }

  function handleApplyPreset(startHour) {
    setDays((prev) =>
      prev.map((day) => {
        const defaultHours = getHorasOrdinariasDia(convertInputDate(day.date));
        return {
          ...day,
          startHour,
          numHours: skipRestDays && day.isRestDay ? 0 : defaultHours,
        };
      })
    );
    setCompensatorio('0');
  }

  function handleClearAll() {
    setDays((prev) => prev.map((day) => ({ ...day, numHours: 0 })));
    setCompensatorio('0');
  }

  function handleUpdateDay(index, field, value) {
    setDays((prev) =>
      prev.map((day, i) => (i === index ? { ...day, [field]: value } : day))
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
              onToggleSkipRestDays={setSkipRestDays}
              onApplyPreset={handleApplyPreset}
              onClearAll={handleClearAll}
            />

            <DayScheduleTable
              days={days}
              onUpdateDay={handleUpdateDay}
              compensatorio={compensatorio}
              onCompensatorioChange={setCompensatorio}
              totalHorasDominicales={payroll.totalHorasDominicales}
              compensatorioError={payroll.compensatorioError}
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
            Cálculo estimado de carácter informativo. No incluye retención en la fuente, fondo de solidaridad pensional ni novedades adicionales.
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
