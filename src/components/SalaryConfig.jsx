import { formatCOP, formatHours } from '../lib/payroll.js';

export default function SalaryConfig({
  salaryMonth,
  auxilioTransporte,
  startDate,
  onSalaryChange,
  onAuxilioChange,
  onStartDateChange,
  onApplySmmlv,
  onQuickQuincena,
  payroll,
}) {
  return (
    <section
      aria-labelledby="config-heading"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <h2 id="config-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            1. Datos base y periodo
          </h2>
          <p className="text-sm text-slate-500">
            Ingresa tu salario mensual y elige la quincena a liquidar.
          </p>
        </div>
        <button
          type="button"
          id="btn-use-smmlv"
          onClick={onApplySmmlv}
          className="text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
        >
          Usar SMMLV {payroll.legalValuesYear}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="salaryMonth"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Salario básico mensual (COP)
          </label>
          <input
            id="salaryMonth"
            type="number"
            min="0"
            step="1000"
            value={salaryMonth}
            onChange={(e) => onSalaryChange(e.target.value)}
            placeholder={String(payroll.smmlv)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 tabular-nums text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
          />
        </div>

        <div>
          <label
            htmlFor="auxilioTransporte"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Auxilio de transporte mensual (COP)
          </label>
          <input
            id="auxilioTransporte"
            type="number"
            min="0"
            step="1000"
            value={auxilioTransporte}
            onChange={(e) => onAuxilioChange(e.target.value)}
            placeholder={String(payroll.auxilioTransporteLegal)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 tabular-nums text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
          />
        </div>
      </div>

      {payroll.exceedsTwoSmmlv && (
        <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Nota: El auxilio de transporte legal aplica para salarios hasta 2 SMMLV ({formatCOP(2 * payroll.smmlv)} en {payroll.legalValuesYear}). Si no recibes este beneficio, puedes cambiarlo a 0.
        </p>
      )}

      <div className="mt-4 pt-4 border-t border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1">
            <label
              htmlFor="startDate"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Fecha de inicio de la quincena
            </label>
            <input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              id="btn-first-quincena"
              onClick={() => onQuickQuincena(1)}
              className="flex-1 sm:flex-none text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
            >
              1.ª quincena (1–15)
            </button>
            <button
              type="button"
              id="btn-second-quincena"
              onClick={() => onQuickQuincena(16)}
              className="flex-1 sm:flex-none text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
            >
              2.ª quincena (16–fin)
            </button>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-2 rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-center">
          <div>
            <dt className="text-[11px] font-medium text-slate-500">Divisor legal</dt>
            <dd className="text-sm font-semibold text-slate-800 tabular-nums">
              {payroll.horasMensuales} h/mes
            </dd>
          </div>
          <div className="sm:border-l border-slate-200/80">
            <dt className="text-[11px] font-medium text-slate-500">Jornada ordinaria</dt>
            <dd className="text-sm font-semibold text-slate-800 tabular-nums">
              {payroll.flexibleSchedule
                ? `≤ 9 h/día (${payroll.horasSemanales} h/sem)`
                : `${formatHours(payroll.ordinaryHoursPerDay)} h/día (${payroll.workWeekDays === 5 ? 'L–V' : 'L–S'})`}
            </dd>
          </div>
          <div className="sm:border-l border-slate-200/80">
            <dt className="text-[11px] font-medium text-slate-500">Inicio nocturno</dt>
            <dd className="text-sm font-semibold text-slate-800 tabular-nums">
              {payroll.nightStartHour}:00
            </dd>
          </div>
          <div className="sm:border-l border-slate-200/80">
            <dt className="text-[11px] font-medium text-slate-500">Recargo dom/fest</dt>
            <dd className="text-sm font-semibold text-slate-800 tabular-nums">
              {payroll.recargoDominicalPercent}%
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
