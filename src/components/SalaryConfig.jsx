import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  PERIOD_META,
  PERIOD_TYPES,
  convertInputDate,
  formatCOP,
  formatCOPInput,
  formatHours,
  getInitialPeriodDate,
  normalizePeriodType,
  parseCOPInput,
} from '../lib/payroll.js';

function QuickChip({ id, active, onClick, children }) {
  return (
    <button
      type="button"
      id={id}
      aria-pressed={active}
      onClick={onClick}
      className={`flex-1 sm:flex-none text-xs font-medium rounded-xl px-3 py-2.5 transition-colors cursor-pointer border whitespace-nowrap ${
        active
          ? 'border-sky-300 bg-sky-50 text-sky-900'
          : 'border-transparent text-slate-700 bg-slate-100 hover:bg-slate-200/80'
      }`}
    >
      {children}
    </button>
  );
}

export default function SalaryConfig({
  periodType = 'quincenal',
  salaryMonth,
  auxilioTransporte,
  startDate,
  onPeriodTypeChange,
  onSalaryChange,
  onAuxilioChange,
  onStartDateChange,
  onApplySmmlv,
  onQuickPeriod,
  onStepPeriod,
  onQuickQuincena,
  onStepQuincena,
  payroll,
}) {
  const safePeriodType = normalizePeriodType(periodType || payroll.periodType);
  const periodMeta = PERIOD_META[safePeriodType];
  const diasPeriodo = payroll.diasPeriodo ?? payroll.diasQuincena ?? periodMeta.defaultCommercialDays;
  const parsedSalary = Number(salaryMonth) || 0;
  const smmlvRatio = payroll.smmlv > 0 && parsedSalary > 0 ? parsedSalary / payroll.smmlv : 0;
  const periodBaseEstimate = parsedSalary > 0 ? (parsedSalary / 30) * diasPeriodo : 0;

  const parsedStart = startDate ? convertInputDate(startDate) : new Date();
  const startDay = parsedStart.getDate();
  const isMonday = parsedStart.getDay() === 1;
  const currentWeekMonday = getInitialPeriodDate(new Date(), 'semanal');
  const currentMonthFirst = getInitialPeriodDate(new Date(), 'mensual');

  const handleQuick = onQuickPeriod || onQuickQuincena;
  const handleStep = onStepPeriod || onStepQuincena;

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
            {periodMeta.choosePrompt}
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <label
              htmlFor="salaryMonth"
              className="block text-sm font-medium text-slate-700"
            >
              Salario básico mensual (COP)
            </label>
            {smmlvRatio > 0 && (
              <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
                ≈ {smmlvRatio.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SMMLV
              </span>
            )}
          </div>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-slate-400"
            >
              $
            </span>
            <input
              id="salaryMonth"
              name="salaryMonth"
              type="text"
              inputMode="numeric"
              enterKeyHint="next"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={formatCOPInput(salaryMonth)}
              onChange={(e) => onSalaryChange(parseCOPInput(e.target.value))}
              placeholder={formatCOPInput(payroll.smmlv)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-7 pr-3.5 py-2.5 text-slate-900 tabular-nums text-base sm:text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="auxilioTransporte"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Auxilio de transporte mensual (COP)
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-slate-400"
            >
              $
            </span>
            <input
              id="auxilioTransporte"
              name="auxilioTransporte"
              type="text"
              inputMode="numeric"
              enterKeyHint="done"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={formatCOPInput(auxilioTransporte)}
              onChange={(e) => onAuxilioChange(parseCOPInput(e.target.value))}
              placeholder={formatCOPInput(payroll.auxilioTransporteLegal)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-7 pr-3.5 py-2.5 text-slate-900 tabular-nums text-base sm:text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
            />
          </div>
        </div>
      </div>

      {payroll.exceedsTwoSmmlv && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          <p>
            Nota: El auxilio de transporte legal aplica para salarios hasta 2 SMMLV ({formatCOP(2 * payroll.smmlv)} en {payroll.legalValuesYear}).
          </p>
          <button
            type="button"
            onClick={() => onAuxilioChange('0')}
            className="shrink-0 font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200/80 border border-amber-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
          >
            Cambiar a $0
          </button>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-slate-100">
        {onPeriodTypeChange && (
          <fieldset className="border-0 p-0 m-0 mb-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
              <legend className="text-sm font-medium text-slate-700">
                Frecuencia de pago
              </legend>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                {diasPeriodo} días comerciales
                {periodBaseEstimate > 0 ? ` · base ${formatCOP(periodBaseEstimate)}` : ''}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200/80">
              {PERIOD_TYPES.map((typeKey) => {
                const meta = PERIOD_META[typeKey];
                const isSelected = safePeriodType === typeKey;
                const radioId = `period-${typeKey}`;
                return (
                  <div key={typeKey} className="relative">
                    <input
                      id={radioId}
                      type="radio"
                      name="periodType"
                      value={typeKey}
                      checked={isSelected}
                      onChange={() => onPeriodTypeChange(typeKey)}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={radioId}
                      className={`block text-center text-xs font-semibold rounded-lg px-2 py-2 cursor-pointer select-none transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-sky-700 peer-focus-visible:outline-offset-1 ${
                        isSelected
                          ? 'bg-white text-sky-900 shadow-xs border border-slate-200/80'
                          : 'text-slate-600 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      {meta.label}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1">
            <label
              htmlFor="startDate"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              {periodMeta.startDateLabel}
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="btn-prev-period"
                aria-label={periodMeta.prevLabel}
                title={periodMeta.prevLabel}
                onClick={() => handleStep && handleStep(-1)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 p-2.5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <input
                id="startDate"
                name="startDate"
                type="date"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="flex-1 min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 text-base sm:text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
              />
              <button
                type="button"
                id="btn-next-period"
                aria-label={periodMeta.nextLabel}
                title={periodMeta.nextLabel}
                onClick={() => handleStep && handleStep(1)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 p-2.5 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {handleQuick && (
            <div className="flex flex-wrap gap-2">
              {safePeriodType === 'quincenal' && (
                <>
                  <QuickChip
                    id="btn-first-quincena"
                    active={startDay === 1}
                    onClick={() => handleQuick(1)}
                  >
                    1.ª (1–15)
                  </QuickChip>
                  <QuickChip
                    id="btn-second-quincena"
                    active={startDay === 16}
                    onClick={() => handleQuick(16)}
                  >
                    2.ª (16–fin)
                  </QuickChip>
                </>
              )}

              {safePeriodType === 'decadal' && (
                <>
                  <QuickChip
                    id="btn-decadal-1"
                    active={startDay === 1}
                    onClick={() => handleQuick(1)}
                  >
                    1.ª (1–10)
                  </QuickChip>
                  <QuickChip
                    id="btn-decadal-2"
                    active={startDay === 11}
                    onClick={() => handleQuick(11)}
                  >
                    2.ª (11–20)
                  </QuickChip>
                  <QuickChip
                    id="btn-decadal-3"
                    active={startDay === 21}
                    onClick={() => handleQuick(21)}
                  >
                    3.ª (21–fin)
                  </QuickChip>
                </>
              )}

              {safePeriodType === 'semanal' && (
                <>
                  <QuickChip
                    id="btn-current-week"
                    active={startDate === currentWeekMonday}
                    onClick={() => handleQuick('current')}
                  >
                    Esta semana
                  </QuickChip>
                  {!isMonday && (
                    <QuickChip
                      id="btn-align-monday"
                      active={false}
                      onClick={() => handleQuick('align_monday')}
                    >
                      Alinear a lunes
                    </QuickChip>
                  )}
                </>
              )}

              {safePeriodType === 'mensual' && (
                <>
                  <QuickChip
                    id="btn-current-month"
                    active={startDate === currentMonthFirst}
                    onClick={() => handleQuick('current')}
                  >
                    Mes actual
                  </QuickChip>
                  {startDay > 1 && (
                    <QuickChip
                      id="btn-first-of-month"
                      active={false}
                      onClick={() => handleQuick('first_of_month')}
                    >
                      1.º del mes
                    </QuickChip>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {payroll.legalValuesClamped && (
          <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Nota: Para el año {payroll.requestedYear} no hay SMMLV oficial registrado en la tabla (2015–2027); se usa {payroll.legalValuesYear} como referencia para los topes legales.
          </p>
        )}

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
