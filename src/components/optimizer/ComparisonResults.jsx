import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  formatCOP,
  formatHours,
  formatPercent,
  formatSignedCOP,
  formatSignedHours,
} from '../../lib/payroll.js';
import { formatYearMonthLabel } from '../../lib/optimizer.js';

function resolveHeroStyles(comparison) {
  if (comparison.cheaperScenario === 'B') {
    return {
      container: 'bg-emerald-950 text-white border-emerald-800/80',
      badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
      subtext: 'text-emerald-200/90',
      tileBg: 'bg-white/8 border-white/10',
      Icon: TrendingDown,
      title: `Ahorro estimado con Escenario B: ${formatCOP(Math.abs(comparison.employerDiffMonth))}/mes`,
    };
  }
  if (comparison.cheaperScenario === 'A') {
    return {
      container: 'bg-amber-950 text-white border-amber-800/80',
      badge: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
      subtext: 'text-amber-200/90',
      tileBg: 'bg-white/8 border-white/10',
      Icon: TrendingUp,
      title: `El Escenario B cuesta ${formatCOP(comparison.employerDiffMonth)} más al mes`,
    };
  }
  return {
    container: 'bg-slate-900 text-white border-slate-800',
    badge: 'bg-slate-700 text-slate-200 border-slate-600',
    subtext: 'text-slate-300',
    tileBg: 'bg-white/8 border-white/10',
    Icon: Sparkles,
    title: 'Ambos escenarios tienen el mismo costo total empresa',
  };
}

function buildComparisonRows(simA, simB, comparison) {
  return [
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
        ? `Neto estimado empleado (salud ${formatPercent(simA.saludRate)} vs ${formatPercent(simB.saludRate)})`
        : 'Neto estimado del empleado',
      valA: formatCOP(simA.employeeNetPay),
      valB: formatCOP(simB.employeeNetPay),
      diff: formatSignedCOP(comparison.employeeNetDiffMonth),
      diffNum: comparison.employeeNetDiffMonth,
      higherIsBetter: true,
      highlight: 'employee',
    },
  ];
}

export default function ComparisonResults({
  simA,
  simB,
  comparison,
  yearMonth,
  numericHeadcount,
  copied,
  onCopyComparison,
  canApplyScenarioB,
  onApplyScenarioB,
}) {
  const maxEmployerCost = Math.max(simA.employerCostPerEmployee, simB.employerCostPerEmployee, 1);
  const heroStyles = resolveHeroStyles(comparison);
  const HeroIcon = heroStyles.Icon;
  const diffPctLabel = `${comparison.employerDiffPercent > 0 ? '+' : ''}${comparison.employerDiffPercent
    .toFixed(1)
    .replace('.', ',')}%`;
  const comparisonRows = buildComparisonRows(simA, simB, comparison);
  const barItems = [
    { name: 'Escenario A', subtitle: simA.shortLabel, sim: simA },
    { name: 'Escenario B', subtitle: simB.shortLabel, sim: simB },
  ];

  return (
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
            onClick={onCopyComparison}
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

          {canApplyScenarioB && (
            <button
              type="button"
              onClick={onApplyScenarioB}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 hover:bg-sky-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            >
              <span>Aplicar Escenario B a la calculadora</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
