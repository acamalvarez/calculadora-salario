import { AlertTriangle } from 'lucide-react';
import {
  HALF_HOUR_OPTIONS,
  LUNCH_OPTIONS,
  formatCOP,
  formatHalfHour,
  formatHours,
  formatPercent,
} from '../../lib/payroll.js';
import { SHIFT_PATTERNS, WEEKDAY_REST_OPTIONS } from '../../lib/optimizer.js';

export default function ScenarioEditorCard({
  slot,
  badgeText,
  accentClass,
  scenario,
  simulation,
  exonerated,
  onSelectPattern,
  onChangeScenario,
}) {
  const idPrefix = `opt-${slot}`;
  const isCurrent = scenario.patternId === 'current';
  const isRotational = Boolean(scenario.isRotational);

  function handleFieldChange(patch) {
    const next = {
      ...scenario,
      ...patch,
    };
    if (
      patch.startHour !== undefined ||
      patch.endHour !== undefined ||
      patch.lunchHours !== undefined
    ) {
      next.fridayEndHour = null;
    }
    if (patch.skipSaturdays === false) {
      next.flexibleSchedule = false;
    }
    if (patch.mandatoryRestDayOfWeek !== undefined && patch.mandatoryRestDayOfWeek !== 0) {
      next.offDayOfWeek = null;
      next.skipRestDays = true;
    }
    onChangeScenario(next);
  }

  return (
    <section
      aria-labelledby={`${idPrefix}-heading`}
      className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex flex-col justify-between gap-4"
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${accentClass}`}
            >
              {badgeText}
            </span>
            <h3
              id={`${idPrefix}-heading`}
              className="text-sm font-bold text-slate-900 truncate"
            >
              Escenario {slot.toUpperCase()}
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 tabular-nums shrink-0">
            {simulation.totalWorkedDays} d · {formatHours(simulation.totalWorkedHours)} h/mes
          </span>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-pattern`}
            className="block text-xs font-semibold text-slate-600 mb-1"
          >
            Patrón de turno
          </label>
          <select
            id={`${idPrefix}-pattern`}
            value={scenario.patternId}
            onChange={(e) => onSelectPattern(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            {SHIFT_PATTERNS.map((pattern) => (
              <option key={pattern.id} value={pattern.id}>
                {pattern.label}
              </option>
            ))}
          </select>
        </div>

        {isCurrent ? (
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600 space-y-1">
            <p className="font-medium text-slate-800">
              Usa el horario configurado en la pestaña Calculadora.
            </p>
            {simulation.projectedFromPeriod ? (
              <p>
                Proyectado al mes completo replicando tus días laborados por día de la semana.
              </p>
            ) : (
              <p>Liquidación mensual exacta con los días actuales de tu calculadora.</p>
            )}
          </div>
        ) : isRotational ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600">
              Ciclo continuo de 6 días: <strong className="text-slate-800">2 días</strong> (06:00–18:00),{' '}
              <strong className="text-slate-800">2 noches</strong> (18:00–06:00) y{' '}
              <strong className="text-slate-800">2 libres</strong>.
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-rest-day`}
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Día de descanso obligatorio (Art. 179)
              </label>
              <select
                id={`${idPrefix}-rest-day`}
                value={scenario.mandatoryRestDayOfWeek}
                onChange={(e) =>
                  handleFieldChange({ mandatoryRestDayOfWeek: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none"
              >
                {WEEKDAY_REST_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-start`}
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  Entrada
                </label>
                <select
                  id={`${idPrefix}-start`}
                  value={scenario.startHour}
                  onChange={(e) => handleFieldChange({ startHour: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 tabular-nums focus:border-sky-600 focus:outline-none"
                >
                  {HALF_HOUR_OPTIONS.map((hour) => (
                    <option key={hour} value={hour}>
                      {formatHalfHour(hour)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-end`}
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  Salida
                </label>
                <select
                  id={`${idPrefix}-end`}
                  value={scenario.endHour}
                  onChange={(e) => handleFieldChange({ endHour: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 tabular-nums focus:border-sky-600 focus:outline-none"
                >
                  {HALF_HOUR_OPTIONS.map((hour) => (
                    <option key={hour} value={hour}>
                      {formatHalfHour(hour)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-lunch`}
                  className="block text-[11px] font-semibold text-slate-600 mb-1"
                >
                  Almuerzo
                </label>
                <select
                  id={`${idPrefix}-lunch`}
                  value={scenario.lunchHours}
                  onChange={(e) => handleFieldChange({ lunchHours: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 tabular-nums focus:border-sky-600 focus:outline-none"
                >
                  {LUNCH_OPTIONS.map((hrs) => (
                    <option key={hrs} value={hrs}>
                      {hrs === 0 ? 'Sin alm.' : `${formatHours(hrs)} h`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-rest-day`}
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                Día de descanso obligatorio (CST Art. 179 Par. 1)
              </label>
              <select
                id={`${idPrefix}-rest-day`}
                value={scenario.mandatoryRestDayOfWeek}
                onChange={(e) =>
                  handleFieldChange({ mandatoryRestDayOfWeek: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-sky-600 focus:outline-none"
              >
                {WEEKDAY_REST_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-0.5 text-xs text-slate-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  id={`${idPrefix}-skip-rest`}
                  type="checkbox"
                  checked={Boolean(scenario.skipRestDays)}
                  onChange={(e) =>
                    handleFieldChange({
                      skipRestDays: e.target.checked,
                      offDayOfWeek: e.target.checked ? null : scenario.offDayOfWeek,
                    })
                  }
                  className="h-3.5 w-3.5 rounded border-slate-300 text-sky-700"
                />
                <span>Descansar día oblig.</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  id={`${idPrefix}-skip-sat`}
                  type="checkbox"
                  checked={Boolean(scenario.skipSaturdays)}
                  onChange={(e) => handleFieldChange({ skipSaturdays: e.target.checked })}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-sky-700"
                />
                <span>Semana L–V (5 días)</span>
              </label>

              {scenario.skipSaturdays && (
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    id={`${idPrefix}-flex`}
                    type="checkbox"
                    checked={Boolean(scenario.flexibleSchedule)}
                    onChange={(e) => handleFieldChange({ flexibleSchedule: e.target.checked })}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-sky-700"
                  />
                  <span>Flexible (hasta 9 h/d · {simulation.payroll.horasSemanales} h/sem)</span>
                </label>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5 tabular-nums">
          <div className="rounded-xl bg-slate-50 px-3 py-2 border border-slate-200/70">
            <p className="text-[11px] font-medium text-slate-500">Costo empresa / emp.</p>
            <p className="text-base font-extrabold text-slate-900">
              {formatCOP(simulation.employerCostPerEmployee)}
            </p>
            <p className="text-[11px] text-slate-500">
              {formatCOP(simulation.effectiveHourlyCost)} / hora
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 px-3 py-2 border border-slate-200/70">
            <p className="text-[11px] font-medium text-slate-500">Neto empleado / mes</p>
            <p className="text-base font-extrabold text-sky-900">
              {formatCOP(simulation.employeeNetPay)}
            </p>
            <p className="text-[11px] text-slate-500">
              Extras/rec.: {formatCOP(simulation.surchargesAndOvertime)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          {simulation.overtimeHours > 0 && (
            <span className="rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-2 py-0.5 tabular-nums">
              {formatHours(simulation.overtimeHours)} h extras
            </span>
          )}
          {simulation.surchargeHours > 0 && (
            <span className="rounded-full bg-sky-50 border border-sky-200 text-sky-800 px-2 py-0.5 tabular-nums">
              {formatHours(simulation.surchargeHours)} h recargo
            </span>
          )}
          {simulation.hasOvertimeCapWarning && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 px-2 py-0.5">
              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              Excede tope extras
            </span>
          )}
          {simulation.is2027HealthReform && exonerated && (
            <span
              className={`rounded-full border px-2 py-0.5 ${
                simulation.exonerationMode === 'marginal_2027'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              {simulation.exonerationMode === 'marginal_2027'
                ? 'Marginal 23% (> 3 SMMLV)'
                : 'Exonerado ≤ 3 SMMLV'}
            </span>
          )}
          {simulation.is2027HealthReform && simulation.saludRate > 0.04 && (
            <span className="rounded-full bg-violet-50 border border-violet-200 text-violet-800 px-2 py-0.5 tabular-nums">
              Salud emp. {formatPercent(simulation.saludRate)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
