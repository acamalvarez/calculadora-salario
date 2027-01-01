import { ArrowDownToLine, RotateCcw, Info } from 'lucide-react';
import {
  MANUAL_HOUR_KEYS,
  PERIOD_META,
  convertInputDate,
  formatCOP,
  formatHours,
  getCostHours,
  normalizeContractType,
  normalizePeriodType,
  parseManualHourValue,
} from '../lib/payroll.js';

const ORDINARY_GROUPS = [
  { key: 'recargo_nocturno', label: 'Recargo nocturno', isSurchargeOnly: true },
  { key: 'extra_diurna', label: 'Extra diurna', isSurchargeOnly: false },
  { key: 'extra_nocturna', label: 'Extra nocturna', isSurchargeOnly: false },
];

const SUNDAY_GROUPS = [
  { key: 'dominical_diurna', label: 'Dominical / festivo diurno', isSurchargeOnly: false },
  { key: 'extra_dominical_diurna', label: 'Extra dominical / festivo diurno', isSurchargeOnly: false },
  { key: 'dominical_nocturna', label: 'Dominical / festivo nocturno', isSurchargeOnly: false },
  { key: 'extra_dominical_nocturna', label: 'Extra dominical / festivo nocturno', isSurchargeOnly: false },
];

function formatFactorBadge(factor, isSurchargeOnly) {
  const pct = Math.round(factor * 100);
  return isSurchargeOnly ? `+${pct}%` : `${pct}%`;
}

function HourField({
  fieldKey,
  label,
  factor,
  isSurchargeOnly,
  value,
  unitRate,
  subtotal,
  enterKeyHint,
  onChange,
}) {
  const id = `manual-${fieldKey}`;
  const hintId = `${id}-hint`;
  const numericHours = parseManualHourValue(value);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
          {label}
        </label>
        <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
          {formatFactorBadge(factor, isSurchargeOnly)}
        </span>
      </div>
      <div className="relative">
        <input
          id={id}
          name={fieldKey}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint={enterKeyHint}
          aria-describedby={hintId}
          placeholder="0"
          value={value ?? ''}
          onChange={(e) => onChange(fieldKey, e.target.value)}
          className="w-full min-h-10 rounded-xl border border-slate-300 bg-white pl-3 pr-8 py-2 text-base sm:text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400"
        >
          h
        </span>
      </div>
      <p id={hintId} className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-[11px] tabular-nums">
        <span className="text-slate-500">{formatCOP(unitRate)}/h</span>
        {numericHours > 0 && subtotal > 0 && (
          <span className="font-semibold text-emerald-700">+{formatCOP(subtotal)}</span>
        )}
      </p>
    </div>
  );
}

export default function ManualHoursSection({
  periodType = 'quincenal',
  contractType = 'tiempo_completo',
  manualWorkedDays = '',
  onManualWorkedDaysChange,
  startDate,
  manualHours,
  payroll,
  hasDailyExtraHours,
  onUpdateManualHour,
  onClearManualHours,
  onImportDailyToManualHours,
  children,
}) {
  const periodMeta = PERIOD_META[normalizePeriodType(periodType)];
  const isPartTime = normalizeContractType(contractType) === 'por_dias';
  const referenceDate = startDate ? convertInputDate(startDate) : new Date();
  const factors = getCostHours(referenceDate);
  const recargoDom = payroll.recargoDominicalPercent / 100;

  const totalEnteredHours = MANUAL_HOUR_KEYS.reduce(
    (sum, key) => sum + (payroll.sumTotalTipoHora[key] || 0),
    0
  );
  const hasAnyManualHours = totalEnteredHours > 0;

  return (
    <section
      aria-labelledby="manual-hours-heading"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <h2 id="manual-hours-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            {isPartTime
              ? '2. Días trabajados y recargos del periodo'
              : '2. Horas extras y recargos del periodo'}
          </h2>
          <p className="text-sm text-slate-500">
            {isPartTime
              ? 'Indica cuántos días laboró en el periodo y, si hubo extras o recargos, ingresa el total acumulado de cada concepto.'
              : `Ingresa el total acumulado de cada concepto (se admiten decimales como 1,5 o 2,25 h). Las horas ordinarias diurnas ya están incluidas en el ${periodMeta.basicLabel.toLowerCase()}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasDailyExtraHours && (
            <button
              id="btn-import-daily-hours"
              type="button"
              onClick={onImportDailyToManualHours}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs font-semibold text-sky-900 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            >
              <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Traer del horario diario</span>
            </button>
          )}
          <button
            id="btn-clear-manual-hours"
            type="button"
            onClick={onClearManualHours}
            disabled={!hasAnyManualHours}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2 ${
              hasAnyManualHours
                ? 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer'
                : 'border-slate-200/70 bg-slate-50 text-slate-400 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Poner en 0 h</span>
          </button>
        </div>
      </div>

      {isPartTime && onManualWorkedDaysChange && (
        <div className="mb-5 rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <label
              htmlFor="manualWorkedDays"
              className="block text-sm font-semibold text-slate-800 mb-0.5"
            >
              Días trabajados {periodMeta.inThisNoun}
            </label>
            <p id="manual-worked-days-hint" className="text-xs text-slate-500">
              Máximo {payroll.diasPeriodo} días para este periodo ({periodMeta.label.toLowerCase()}).
            </p>
          </div>
          <input
            id="manualWorkedDays"
            name="manualWorkedDays"
            type="number"
            inputMode="numeric"
            min="0"
            max={payroll.diasPeriodo}
            step="1"
            aria-describedby="manual-worked-days-hint"
            value={manualWorkedDays}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === '') {
                onManualWorkedDaysChange('');
                return;
              }
              const clamped = Math.max(
                0,
                Math.min(payroll.diasPeriodo, Math.floor(Number(raw) || 0))
              );
              onManualWorkedDaysChange(String(clamped));
            }}
            className="w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
          />
        </div>
      )}

      <div className="space-y-5">
        <fieldset className="border-0 p-0 m-0">
          <legend className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Días ordinarios
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {ORDINARY_GROUPS.map((item) => {
              const factor = factors[item.key];
              return (
                <HourField
                  key={item.key}
                  fieldKey={item.key}
                  label={item.label}
                  factor={factor}
                  isSurchargeOnly={item.isSurchargeOnly}
                  value={manualHours[item.key]}
                  unitRate={payroll.salaryHour * factor}
                  subtotal={payroll.pagoPorTipoHora[item.key] || 0}
                  enterKeyHint="next"
                  onChange={onUpdateManualHour}
                />
              );
            })}
          </div>
        </fieldset>

        <fieldset className="border-0 p-0 m-0 pt-4 border-t border-slate-100">
          <legend className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Domingos y festivos (recargo vigente: {payroll.recargoDominicalPercent}%)
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {SUNDAY_GROUPS.map((item, idx) => {
              let factor = factors[item.key];
              let isSurchargeOnly = item.isSurchargeOnly;
              if (isPartTime && item.key === 'dominical_diurna') {
                factor = recargoDom;
                isSurchargeOnly = true;
              } else if (isPartTime && item.key === 'dominical_nocturna') {
                factor = +(recargoDom + 0.35).toFixed(2);
                isSurchargeOnly = true;
              }
              return (
                <HourField
                  key={item.key}
                  fieldKey={item.key}
                  label={item.label}
                  factor={factor}
                  isSurchargeOnly={isSurchargeOnly}
                  value={manualHours[item.key]}
                  unitRate={payroll.salaryHour * factor}
                  subtotal={payroll.pagoPorTipoHora[item.key] || 0}
                  enterKeyHint={idx === SUNDAY_GROUPS.length - 1 ? 'done' : 'next'}
                  onChange={onUpdateManualHour}
                />
              );
            })}
          </div>
        </fieldset>
      </div>

      {hasAnyManualHours && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs tabular-nums">
          <span className="font-medium text-slate-600">
            Total registrado: <strong className="text-slate-900">{formatHours(totalEnteredHours)} h</strong>
          </span>
          <span className="font-bold text-emerald-700">
            +{formatCOP(payroll.pagoHoras)}
          </span>
        </div>
      )}

      {payroll.overtimePeriodExceeded && (
        <p
          role="status"
          className="mt-4 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
        >
          Aviso legal (Ley 50 de 1990, Art. 22): El tope máximo es de 12 h extras/semana (aprox.{' '}
          <strong>{formatHours(payroll.overtimePeriodExceeded.limit)} h</strong> para este periodo de{' '}
          {payroll.diasPeriodo} días). Registraste{' '}
          <strong>{formatHours(payroll.overtimePeriodExceeded.hours)} h</strong> extras.
        </p>
      )}

      {payroll.hasMidPeriodRuleChange && (
        <p className="mt-3 flex items-start gap-2 text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">
          <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Este periodo cruza un cambio normativo (divisor legal o recargo dominical). En modo Totales se aplican las tarifas vigentes al <strong>{startDate}</strong>; si necesitas exactitud día por día, usa el modo <strong>Calendario diario</strong>.
          </span>
        </p>
      )}

      {children}
    </section>
  );
}
