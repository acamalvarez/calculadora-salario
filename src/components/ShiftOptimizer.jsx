import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  ARL_RISK_RATES,
  HALF_HOUR_OPTIONS,
  LUNCH_OPTIONS,
  convertInputDate,
  formatCOP,
  formatCOPInput,
  formatHalfHour,
  formatHours,
  getLegalValuesForDate,
  parseCOPInput,
} from '../lib/payroll.js';
import {
  QUICK_COMPARISONS,
  SHIFT_PATTERNS,
  WEEKDAY_REST_OPTIONS,
  buildComparisonSummary,
  compareMonthlyScenarios,
  createScenarioFromPattern,
  formatYearMonthLabel,
  getBenchmarkMonthOptions,
  normalizeYearMonth,
  simulateMonthlyPattern,
} from '../lib/optimizer.js';

function formatSignedCOP(value) {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  if (rounded === 0) return formatCOP(0);
  return rounded > 0 ? `+${formatCOP(rounded)}` : `-${formatCOP(Math.abs(rounded))}`;
}

function formatSignedHours(value) {
  const num = Number.isFinite(value) ? value : 0;
  if (Math.abs(num) < 0.01) return '0 h';
  return `${num > 0 ? '+' : '-'}${formatHours(Math.abs(num))} h`;
}

function formatPct(rate) {
  return `${(rate * 100).toFixed(1).replace('.', ',')}%`;
}

function ScenarioEditorCard({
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
              Salud emp. {formatPct(simulation.saludRate)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ShiftOptimizer({
  salaryMonth,
  auxilioTransporte,
  onSalaryChange,
  onAuxilioChange,
  startDate,
  periodType,
  days,
  skipRestDays,
  skipSaturdays,
  flexibleSchedule,
  mandatoryRestDayOfWeek,
  onApplyScenarioB,
}) {
  const [yearMonth, setYearMonth] = useState(() => normalizeYearMonth(null, startDate || new Date()));
  const [headcount, setHeadcount] = useState('1');
  const [arlRiskClass, setArlRiskClass] = useState(1);
  const [exonerated, setExonerated] = useState(true);
  const [scenarioA, setScenarioA] = useState(() => createScenarioFromPattern('l_s_6x8_legacy'));
  const [scenarioB, setScenarioB] = useState(() => createScenarioFromPattern('l_s_6x7'));
  const [copied, setCopied] = useState(false);

  const benchmarks = useMemo(() => getBenchmarkMonthOptions(new Date()), []);
  const monthLegal = useMemo(
    () => getLegalValuesForDate(convertInputDate(`${normalizeYearMonth(yearMonth)}-01`)),
    [yearMonth]
  );

  const numericSalary = parseFloat(salaryMonth) || 0;
  const numericAuxilio = parseFloat(auxilioTransporte) || 0;
  const numericHeadcount = Math.max(1, Math.min(500, Math.floor(Number(headcount) || 1)));
  const smmlvRatio = monthLegal.smmlv > 0 ? numericSalary / monthLegal.smmlv : 0;

  const currentContext = useMemo(
    () => ({
      days,
      periodType,
      startDate,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
    }),
    [
      days,
      periodType,
      startDate,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
    ]
  );

  const simA = useMemo(
    () =>
      simulateMonthlyPattern({
        yearMonth,
        salaryMonth: numericSalary,
        auxilioTransporteMonth: numericAuxilio,
        scenario: scenarioA,
        currentContext,
        arlRiskClass,
        exonerated,
        headcount: numericHeadcount,
      }),
    [
      yearMonth,
      numericSalary,
      numericAuxilio,
      scenarioA,
      currentContext,
      arlRiskClass,
      exonerated,
      numericHeadcount,
    ]
  );

  const simB = useMemo(
    () =>
      simulateMonthlyPattern({
        yearMonth,
        salaryMonth: numericSalary,
        auxilioTransporteMonth: numericAuxilio,
        scenario: scenarioB,
        currentContext,
        arlRiskClass,
        exonerated,
        headcount: numericHeadcount,
      }),
    [
      yearMonth,
      numericSalary,
      numericAuxilio,
      scenarioB,
      currentContext,
      arlRiskClass,
      exonerated,
      numericHeadcount,
    ]
  );

  const comparison = useMemo(() => compareMonthlyScenarios(simA, simB), [simA, simB]);

  function handleQuickComparison(preset) {
    setScenarioA(createScenarioFromPattern(preset.patternA));
    setScenarioB(createScenarioFromPattern(preset.patternB));
  }

  function handleSwapScenarios() {
    setScenarioA(scenarioB);
    setScenarioB(scenarioA);
  }

  function handleApplyMonthSmmlv() {
    onSalaryChange(String(monthLegal.smmlv));
    onAuxilioChange(String(monthLegal.auxilioTransporte));
  }

  async function handleCopyComparison() {
    const text = buildComparisonSummary(simA, simB, comparison);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  }

  const maxEmployerCost = Math.max(simA.employerCostPerEmployee, simB.employerCostPerEmployee, 1);

  const heroStyles =
    comparison.cheaperScenario === 'B'
      ? {
          container: 'bg-emerald-950 text-white border-emerald-800/80',
          badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
          subtext: 'text-emerald-200/90',
          tileBg: 'bg-white/8 border-white/10',
          Icon: TrendingDown,
          title: `Ahorro estimado con Escenario B: ${formatCOP(Math.abs(comparison.employerDiffMonth))}/mes`,
        }
      : comparison.cheaperScenario === 'A'
        ? {
            container: 'bg-amber-950 text-white border-amber-800/80',
            badge: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
            subtext: 'text-amber-200/90',
            tileBg: 'bg-white/8 border-white/10',
            Icon: TrendingUp,
            title: `El Escenario B cuesta ${formatCOP(comparison.employerDiffMonth)} más al mes`,
          }
        : {
            container: 'bg-slate-900 text-white border-slate-800',
            badge: 'bg-slate-700 text-slate-200 border-slate-600',
            subtext: 'text-slate-300',
            tileBg: 'bg-white/8 border-white/10',
            Icon: Sparkles,
            title: 'Ambos escenarios tienen el mismo costo total empresa',
          };

  const HeroIcon = heroStyles.Icon;
  const diffPctLabel = `${comparison.employerDiffPercent > 0 ? '+' : ''}${comparison.employerDiffPercent
    .toFixed(1)
    .replace('.', ',')}%`;

  const comparisonRows = [
    {
      label: 'Horas trabajadas al mes',
      valA: `${formatHours(simA.totalWorkedHours)} h`,
      valB: `${formatHours(simB.totalWorkedHours)} h`,
      diff: formatSignedHours(comparison.workedHoursDiff),
      diffNum: comparison.workedHoursDiff,
      neutral: true,
    },
    {
      label: 'Horas extras (25% / 75% / dom.)',
      valA: `${formatHours(simA.overtimeHours)} h`,
      valB: `${formatHours(simB.overtimeHours)} h`,
      diff: formatSignedHours(comparison.overtimeHoursDiff),
      diffNum: comparison.overtimeHoursDiff,
      lowerIsBetter: true,
    },
    {
      label: 'Salario básico + auxilio transporte',
      valA: formatCOP(simA.basicAndTransport),
      valB: formatCOP(simB.basicAndTransport),
      diff: formatSignedCOP(simB.basicAndTransport - simA.basicAndTransport),
      diffNum: simB.basicAndTransport - simA.basicAndTransport,
      lowerIsBetter: true,
    },
    {
      label: 'Recargos y horas extras',
      valA: formatCOP(simA.surchargesAndOvertime),
      valB: formatCOP(simB.surchargesAndOvertime),
      diff: formatSignedCOP(comparison.surchargesDiffMonth),
      diffNum: comparison.surchargesDiffMonth,
      lowerIsBetter: true,
    },
    {
      label: 'Aportes empleador (salud, pensión, ARL, caja, parafiscales)',
      valA: formatCOP(simA.employer.aportesEmpleador.total),
      valB: formatCOP(simB.employer.aportesEmpleador.total),
      diff: formatSignedCOP(
        simB.employer.aportesEmpleador.total - simA.employer.aportesEmpleador.total
      ),
      diffNum: simB.employer.aportesEmpleador.total - simA.employer.aportesEmpleador.total,
      lowerIsBetter: true,
    },
    {
      label: 'Provisión prestaciones sociales',
      valA: formatCOP(simA.employer.prestaciones.total),
      valB: formatCOP(simB.employer.prestaciones.total),
      diff: formatSignedCOP(simB.employer.prestaciones.total - simA.employer.prestaciones.total),
      diffNum: simB.employer.prestaciones.total - simA.employer.prestaciones.total,
      lowerIsBetter: true,
    },
    {
      label: 'Costo total empresa / empleado',
      valA: formatCOP(simA.employerCostPerEmployee),
      valB: formatCOP(simB.employerCostPerEmployee),
      diff: formatSignedCOP(comparison.employerDiffMonth),
      diffNum: comparison.employerDiffMonth,
      lowerIsBetter: true,
      highlight: 'employer',
    },
    {
      label: 'Costo efectivo por hora trabajada',
      valA: `${formatCOP(simA.effectiveHourlyCost)}/h`,
      valB: `${formatCOP(simB.effectiveHourlyCost)}/h`,
      diff: `${formatSignedCOP(comparison.hourlyCostDiff)}/h`,
      diffNum: comparison.hourlyCostDiff,
      lowerIsBetter: true,
    },
    {
      label: simA.is2027HealthReform
        ? `Neto estimado empleado (salud ${formatPct(simA.saludRate)} vs ${formatPct(simB.saludRate)})`
        : 'Neto estimado del empleado',
      valA: formatCOP(simA.employeeNetPay),
      valB: formatCOP(simB.employeeNetPay),
      diff: formatSignedCOP(comparison.employeeNetDiffMonth),
      diffNum: comparison.employeeNetDiffMonth,
      higherIsBetter: true,
      highlight: 'employee',
    },
  ];

  const barItems = [
    { name: 'Escenario A', subtitle: simA.shortLabel, sim: simA },
    { name: 'Escenario B', subtitle: simB.shortLabel, sim: simB },
  ];

  return (
    <div className="space-y-6">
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
              Simulador de turnos &ldquo;What-If&rdquo;
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Compara dos patrones de turno durante un mes calendario completo y mide el impacto real en costo empresa y neto del trabajador.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSwapScenarios}
            className="self-start inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Intercambiar A ↔ B</span>
          </button>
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
                  onClick={() => handleQuickComparison(preset)}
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
          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor="opt-salary" className="text-xs font-semibold text-slate-700">
                Salario mensual
              </label>
              <span className="text-[11px] font-semibold text-sky-800 tabular-nums">
                {smmlvRatio.toFixed(2).replace('.', ',')} SMMLV
              </span>
            </div>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                $
              </span>
              <input
                id="opt-salary"
                type="text"
                inputMode="numeric"
                value={formatCOPInput(salaryMonth)}
                onChange={(e) => onSalaryChange(parseCOPInput(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white pl-7 pr-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="opt-auxilio" className="block text-xs font-semibold text-slate-700 mb-1">
              Auxilio de transporte
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                $
              </span>
              <input
                id="opt-auxilio"
                type="text"
                inputMode="numeric"
                value={formatCOPInput(auxilioTransporte)}
                onChange={(e) => onAuxilioChange(parseCOPInput(e.target.value))}
                className="w-full rounded-xl border border-slate-300 bg-white pl-7 pr-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="opt-month" className="block text-xs font-semibold text-slate-700 mb-1">
              Mes a simular
            </label>
            <input
              id="opt-month"
              type="month"
              value={yearMonth}
              onChange={(e) => setYearMonth(normalizeYearMonth(e.target.value, yearMonth))}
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
                onChange={(e) => setHeadcount(e.target.value)}
                onBlur={() => setHeadcount(String(numericHeadcount))}
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {benchmarks.map((bm) => {
              const isActive = yearMonth === bm.yearMonth;
              return (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => setYearMonth(bm.yearMonth)}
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
                onClick={handleApplyMonthSmmlv}
                className="rounded-lg border border-sky-200 bg-white hover:bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 transition-colors cursor-pointer"
              >
                Usar SMMLV {monthLegal.year} ({formatCOP(monthLegal.smmlv)})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                id="opt-exonerated"
                type="checkbox"
                checked={exonerated}
                onChange={(e) => setExonerated(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-700"
              />
              <span>
                {simA.is2027HealthReform
                  ? 'Exonerado Art. 114-1 (≤ 3 SMMLV · marginal)'
                  : 'Exonerado Art. 114-1 (< 10 SMMLV)'}
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              <label htmlFor="opt-arl" className="text-slate-600 font-medium">
                ARL:
              </label>
              <select
                id="opt-arl"
                value={arlRiskClass}
                onChange={(e) => setArlRiskClass(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-sky-600 focus:outline-none"
              >
                {Object.entries(ARL_RISK_RATES).map(([level, info]) => (
                  <option key={level} value={level}>
                    {info.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ScenarioEditorCard
          slot="a"
          badgeText="Base"
          accentClass="bg-slate-100 text-slate-700"
          scenario={scenarioA}
          simulation={simA}
          exonerated={exonerated}
          onSelectPattern={(patternId) => setScenarioA(createScenarioFromPattern(patternId))}
          onChangeScenario={setScenarioA}
        />
        <ScenarioEditorCard
          slot="b"
          badgeText="Propuesto"
          accentClass="bg-sky-100 text-sky-800"
          scenario={scenarioB}
          simulation={simB}
          exonerated={exonerated}
          onSelectPattern={(patternId) => setScenarioB(createScenarioFromPattern(patternId))}
          onChangeScenario={setScenarioB}
        />
      </div>

      <section
        aria-labelledby="optimizer-results-heading"
        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
      >
        <div className={`p-5 sm:p-6 border-b ${heroStyles.container}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <HeroIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <h2
                  id="optimizer-results-heading"
                  className="text-lg sm:text-xl font-extrabold tracking-tight"
                >
                  {heroStyles.title}
                </h2>
              </div>
              <p className={`text-xs sm:text-sm ${heroStyles.subtext}`}>
                Comparando <strong className="text-white">{simA.shortLabel}</strong> vs.{' '}
                <strong className="text-white">{simB.shortLabel}</strong> en{' '}
                {formatYearMonthLabel(yearMonth)}
                {numericHeadcount > 1 ? ` para ${numericHeadcount} empleados` : ''}.
              </p>
            </div>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold tabular-nums ${heroStyles.badge}`}
            >
              {diffPctLabel} costo empresa
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 tabular-nums">
            <div className={`rounded-xl border p-3 ${heroStyles.tileBg}`}>
              <p className="text-[11px] uppercase tracking-wider opacity-75">
                Diferencia / emp. (mes)
              </p>
              <p className="text-lg font-extrabold mt-0.5">
                {formatSignedCOP(comparison.employerDiffMonth)}
              </p>
            </div>

            <div className={`rounded-xl border p-3 ${heroStyles.tileBg}`}>
              <p className="text-[11px] uppercase tracking-wider opacity-75">
                Equipo mensual (×{numericHeadcount})
              </p>
              <p className="text-lg font-extrabold mt-0.5">
                {formatSignedCOP(comparison.employerDiffTeam)}
              </p>
            </div>

            <div className={`rounded-xl border p-3 ${heroStyles.tileBg}`}>
              <p className="text-[11px] uppercase tracking-wider opacity-75">
                Proyección 12 meses
              </p>
              <p className="text-lg font-extrabold mt-0.5">
                {formatSignedCOP(comparison.employerDiffAnnual)}
              </p>
            </div>

            <div className={`rounded-xl border p-3 ${heroStyles.tileBg}`}>
              <p className="text-[11px] uppercase tracking-wider opacity-75">
                Impacto neto empleado
              </p>
              <p className="text-lg font-extrabold mt-0.5">
                {formatSignedCOP(comparison.employeeNetDiffMonth)}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {comparison.insights.length > 0 && (
            <div className="space-y-2" role="region" aria-label="Alertas de umbrales legales">
              {comparison.insights.map((insight) => (
                <div
                  key={insight.code}
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                    insight.type === 'positive'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {insight.type === 'positive' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <p>{insight.text}</p>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Composición del costo empresa por empleado
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-700" aria-hidden="true" />
                  Básico + Auxilio
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" aria-hidden="true" />
                  Recargos y Extras
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-600" aria-hidden="true" />
                  Aportes + Prestaciones
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {barItems.map(({ name, subtitle, sim }) => {
                const basicPct = (sim.basicAndTransport / maxEmployerCost) * 100;
                const surchargesPct = (sim.surchargesAndOvertime / maxEmployerCost) * 100;
                const benefitsPct = (sim.benefitsAndContributions / maxEmployerCost) * 100;
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                      <span className="font-semibold text-slate-800">
                        {name} <span className="font-normal text-slate-500">· {subtitle}</span>
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatCOP(sim.employerCostPerEmployee)}
                      </span>
                    </div>
                    <div
                      className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full bg-slate-700 transition-all duration-300"
                        style={{ width: `${basicPct}%` }}
                      />
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${surchargesPct}%` }}
                      />
                      <div
                        className="h-full bg-sky-600 transition-all duration-300"
                        style={{ width: `${benefitsPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto -mx-5 sm:mx-0">
            <table className="w-full min-w-[540px] text-xs sm:text-sm border-collapse tabular-nums">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <th scope="col" className="py-2.5 pl-5 sm:pl-2 pr-3 font-semibold">
                    Concepto mensual (1 empleado)
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right font-semibold">
                    Escenario A
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right font-semibold">
                    Escenario B
                  </th>
                  <th scope="col" className="py-2.5 pl-3 pr-5 sm:pr-2 text-right font-semibold">
                    Diferencia (B − A)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {comparisonRows.map((row) => {
                  let diffColor = 'text-slate-600';
                  if (!row.neutral && Math.abs(row.diffNum) >= 1) {
                    if (row.lowerIsBetter) {
                      diffColor = row.diffNum < 0 ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold';
                    } else if (row.higherIsBetter) {
                      diffColor = row.diffNum > 0 ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold';
                    }
                  }

                  const rowBg =
                    row.highlight === 'employer'
                      ? 'bg-slate-50 font-bold text-slate-900'
                      : row.highlight === 'employee'
                        ? 'bg-sky-50/50 font-semibold text-slate-900'
                        : 'text-slate-700';

                  return (
                    <tr key={row.label} className={rowBg}>
                      <th scope="row" className="py-2.5 pl-5 sm:pl-2 pr-3 text-left font-medium">
                        <span className={row.highlight ? 'font-bold text-slate-900' : ''}>
                          {row.label}
                        </span>
                      </th>
                      <td className="py-2.5 px-3 text-right">{row.valA}</td>
                      <td className="py-2.5 px-3 text-right">{row.valB}</td>
                      <td className={`py-2.5 pl-3 pr-5 sm:pr-2 text-right ${diffColor}`}>
                        {row.diff}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleCopyComparison}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Comparativa copiada</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <span>Copiar comparativa</span>
                </>
              )}
            </button>

            {scenarioB.patternId !== 'current' && (
              <button
                type="button"
                onClick={() => onApplyScenarioB(scenarioB, yearMonth)}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-700 hover:bg-sky-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
              >
                <span>Aplicar Escenario B a la calculadora</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
