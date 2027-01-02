import { ArrowLeftRight, BookOpen, Users } from 'lucide-react';
import { formatCOP } from '../../lib/payroll.js';
import {
  QUICK_COMPARISONS,
  formatYearMonthLabel,
  normalizeYearMonth,
} from '../../lib/optimizer.js';
import CurrencyInput from '../ui/CurrencyInput.jsx';
import EmployerControls from '../ui/EmployerControls.jsx';

export default function OptimizerAssumptions({
  salaryMonth,
  auxilioTransporte,
  forceExtralegalAuxilio = false,
  onSalaryChange,
  onAuxilioChange,
  onForceExtralegalAuxilioChange,
  numericSalary,
  smmlvRatio,
  yearMonth,
  onYearMonthChange,
  headcount,
  numericHeadcount,
  onHeadcountChange,
  onHeadcountBlur,
  benchmarks,
  monthLegal,
  onApplyMonthSmmlv,
  exonerated,
  onExoneratedChange,
  arlRiskClass,
  onArlRiskClassChange,
  scenarioA,
  scenarioB,
  onQuickComparison,
  onSwapScenarios,
  simA,
  onOpenGuide,
}) {
  const numericAuxilio = parseFloat(auxilioTransporte) || 0;
  const exceedsTwoSmmlv = numericAuxilio > 0 && numericSalary > 2 * monthLegal.smmlv;

  return (
    <section
      aria-labelledby="optimizer-assumptions-heading"
      className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2
            id="optimizer-assumptions-heading"
            className="text-lg font-bold text-slate-900 tracking-tight"
          >
            Simulador de turnos
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Compara dos patrones de turno durante un mes calendario completo y mide el impacto real en costo empresa y neto del trabajador.
          </p>
        </div>
        <div className="self-start flex flex-wrap items-center gap-2 shrink-0">
          {onOpenGuide && (
            <button
              type="button"
              id="btn-optimizer-guide"
              onClick={onOpenGuide}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs font-semibold text-sky-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>¿Cómo funciona?</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSwapScenarios}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Intercambiar A ↔ B</span>
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Comparativas frecuentes
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_COMPARISONS.map((preset) => {
            const isSelected =
              scenarioA.patternId === preset.patternA &&
              scenarioB.patternId === preset.patternB;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onQuickComparison(preset)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2 ${
                  isSelected
                    ? 'border-sky-300 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end pt-2 border-t border-slate-100">
        <CurrencyInput
          id="opt-salary"
          label="Salario mensual"
          labelEnd={
            <span className="text-[11px] font-semibold text-sky-800 tabular-nums">
              {smmlvRatio.toFixed(2).replace('.', ',')} SMMLV
            </span>
          }
          value={salaryMonth}
          onChange={onSalaryChange}
          size="sm"
        />

        <CurrencyInput
          id="opt-auxilio"
          label="Auxilio de transporte"
          value={auxilioTransporte}
          onChange={onAuxilioChange}
          size="sm"
        />

        <div>
          <label htmlFor="opt-month" className="block text-xs font-semibold text-slate-700 mb-1">
            Mes a simular
          </label>
          <input
            id="opt-month"
            type="month"
            value={yearMonth}
            onChange={(e) => onYearMonthChange(normalizeYearMonth(e.target.value, yearMonth))}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          />
        </div>

        <div>
          <label htmlFor="opt-headcount" className="block text-xs font-semibold text-slate-700 mb-1">
            Tamaño del equipo
          </label>
          <div className="relative">
            <Users
              className="pointer-events-none w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="opt-headcount"
              type="number"
              min={1}
              max={500}
              value={headcount}
              onChange={(e) => onHeadcountChange(e.target.value)}
              onBlur={() => onHeadcountBlur(String(numericHeadcount))}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>
        </div>
      </div>

      {exceedsTwoSmmlv && (
        <div
          role="status"
          id="opt-auxilio-two-smmlv-banner"
          className={`flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg px-3 py-2 border ${
            forceExtralegalAuxilio
              ? 'text-sky-900 bg-sky-50 border-sky-200'
              : 'text-amber-800 bg-amber-50 border-amber-200'
          }`}
        >
          {forceExtralegalAuxilio ? (
            <>
              <p>
                Incluyendo auxilio extralegal ({formatCOP(numericAuxilio)}/mes) pese a superar 2 SMMLV ({formatCOP(2 * monthLegal.smmlv)} en {monthLegal.year}).
              </p>
              <button
                type="button"
                onClick={() => onForceExtralegalAuxilioChange?.(false)}
                className="shrink-0 font-semibold text-sky-900 bg-white hover:bg-sky-100 border border-sky-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
              >
                Aplicar tope legal ($0)
              </button>
            </>
          ) : (
            <>
              <p>
                Auxilio aplicado en $0: supera el tope legal de 2 SMMLV ({formatCOP(2 * monthLegal.smmlv)} en {monthLegal.year}).
              </p>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {onForceExtralegalAuxilioChange && (
                  <button
                    type="button"
                    onClick={() => onForceExtralegalAuxilioChange(true)}
                    className="font-semibold text-amber-900 bg-white hover:bg-amber-100 border border-amber-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
                  >
                    Incluir extralegal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAuxilioChange('0')}
                  className="font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200/80 border border-amber-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
                >
                  Limpiar campo
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {benchmarks.map((bm) => {
            const isActive = yearMonth === bm.yearMonth;
            return (
              <button
                key={bm.id}
                type="button"
                onClick={() => onYearMonthChange(bm.yearMonth)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-sky-300 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'
                }`}
              >
                {bm.label}
              </button>
            );
          })}
          {numericSalary !== monthLegal.smmlv && (
            <button
              type="button"
              onClick={onApplyMonthSmmlv}
              className="rounded-lg border border-sky-200 bg-white hover:bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 transition-colors cursor-pointer"
            >
              Usar SMMLV {monthLegal.year} ({formatCOP(monthLegal.smmlv)})
            </button>
          )}
        </div>

        <EmployerControls
          exonerated={exonerated}
          onExoneratedChange={onExoneratedChange}
          arlRiskClass={arlRiskClass}
          onArlRiskClassChange={onArlRiskClassChange}
          is2027HealthReform={simA.is2027HealthReform}
          exonerationId="opt-exonerated"
          arlId="opt-arl"
          exonerationLabelFull={false}
          className="flex flex-wrap items-center gap-3 text-xs"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2 text-xs text-slate-600 tabular-nums">
        <span className="font-semibold text-slate-800">{formatYearMonthLabel(yearMonth)}</span>
        <span aria-hidden="true">·</span>
        <span>
          Jornada máx. {simA.payroll.horasSemanales} h/sem (divisor {simA.payroll.horasMensuales})
        </span>
        <span aria-hidden="true">·</span>
        <span>Nocturno desde {simA.payroll.nightStartHour}:00</span>
        <span aria-hidden="true">·</span>
        <span>Dominical {simA.payroll.recargoDominicalPercent}%</span>
        {simA.is2027HealthReform && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-violet-800">
              Reforma salud 2027 activa (umbral 3 SMMLV: {formatCOP(3 * monthLegal.smmlv)})
            </span>
          </>
        )}
      </div>
    </section>
  );
}
