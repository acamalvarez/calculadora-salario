import { convertInputDate } from '../payroll/calendar.js';
import { formatCOP } from '../payroll/formatting.js';
import { formatHalfHour, formatHours } from '../payroll/shifts.js';
import { getWeekdayRestOption } from './patterns.js';
import { normalizeYearMonth } from './scenarioBuilder.js';

export function formatYearMonthLabel(yearMonth) {
  const safe = normalizeYearMonth(yearMonth);
  const dateObj = convertInputDate(`${safe}-01`);
  const formatted = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function describeScenarioSchedule(scenario) {
  if (!scenario) return '';
  if (scenario.patternId === 'current') return 'Horario actual de la calculadora';
  if (scenario.isRotational) return '2d (06:00–18:00) · 2n (18:00–06:00) · 2 libres';

  const hoursLabel =
    scenario.fridayEndHour !== null && scenario.fridayEndHour !== undefined
      ? `${formatHalfHour(scenario.startHour)}–${formatHalfHour(scenario.endHour)} L–J · ${formatHalfHour(scenario.startHour)}–${formatHalfHour(scenario.fridayEndHour)} V`
      : `${formatHalfHour(scenario.startHour)}–${formatHalfHour(scenario.endHour)}`;
  const lunchLabel = scenario.lunchHours > 0 ? ` · ${formatHours(scenario.lunchHours)} h alm.` : '';
  const restOpt = getWeekdayRestOption(scenario.mandatoryRestDayOfWeek);
  const restLabel = ` · Desc. oblig.: ${restOpt.shortLabel}`;
  const weekLabel = scenario.skipSaturdays
    ? scenario.flexibleSchedule
      ? ' · L–V flex.'
      : ' · L–V'
    : ' · 6 días';

  return `${hoursLabel}${lunchLabel}${weekLabel}${restLabel}`;
}

export function buildComparisonSummary(simA, simB, comparison) {
  const monthLabel = formatYearMonthLabel(simA.yearMonth);
  const sign = (val) => (val > 0 ? `+${formatCOP(val)}` : formatCOP(val));
  const pctStr = `${comparison.employerDiffPercent > 0 ? '+' : ''}${comparison.employerDiffPercent.toFixed(1).replace('.', ',')}%`;
  const teamLabel =
    simA.headcount > 1 ? ` · Equipo de ${simA.headcount} empleados` : ' · 1 empleado';

  const headline =
    comparison.cheaperScenario === 'B'
      ? `Ahorro con Escenario B: ${formatCOP(Math.abs(comparison.employerDiffMonth))}/mes por empleado (${pctStr})`
      : comparison.cheaperScenario === 'A'
        ? `Sobrecosto con Escenario B: +${formatCOP(comparison.employerDiffMonth)}/mes por empleado (${pctStr})`
        : 'Sin diferencia significativa de costo empresa entre ambos escenarios';

  const lines = [
    `Comparativa de turnos · ${monthLabel}${teamLabel}`,
    `Reglas aplicadas: jornada ${simA.payroll.horasSemanales} h/sem (divisor ${simA.payroll.horasMensuales}) · nocturno ${simA.payroll.nightStartHour}:00 · dominical ${simA.payroll.recargoDominicalPercent}%`,
    '',
    `Escenario A (Actual): ${simA.label}`,
    `  Horario: ${simA.scheduleSummary}`,
    `  Horas: ${formatHours(simA.totalWorkedHours)} h (${formatHours(simA.overtimeHours)} h extras · ${formatHours(simA.surchargeHours)} h recargos)`,
    `  Costo total empresa / emp.: ${formatCOP(simA.employerCostPerEmployee)} (${formatCOP(simA.effectiveHourlyCost)}/h)`,
    `  Neto estimado empleado: ${formatCOP(simA.employeeNetPay)}`,
    '',
    `Escenario B (Propuesto): ${simB.label}`,
    `  Horario: ${simB.scheduleSummary}`,
    `  Horas: ${formatHours(simB.totalWorkedHours)} h (${formatHours(simB.overtimeHours)} h extras · ${formatHours(simB.surchargeHours)} h recargos)`,
    `  Costo total empresa / emp.: ${formatCOP(simB.employerCostPerEmployee)} (${formatCOP(simB.effectiveHourlyCost)}/h)`,
    `  Neto estimado empleado: ${formatCOP(simB.employeeNetPay)}`,
    '',
    `RESULTADO:`,
    `- ${headline}`,
    ...(simA.headcount > 1
      ? [`- Impacto equipo mensual (×${simA.headcount}): ${sign(comparison.employerDiffTeam)}`]
      : []),
    `- Proyección 12 meses${simA.headcount > 1 ? ` (×${simA.headcount})` : ''}: ${sign(comparison.employerDiffAnnual)}`,
    `- Diferencia en neto del empleado: ${sign(comparison.employeeNetDiffMonth)}/mes`,
  ];

  if (comparison.insights.length > 0) {
    lines.push('');
    lines.push('ALERTAS E IMPACTOS LEGALES:');
    for (const insight of comparison.insights) {
      lines.push(`- ${insight.text}`);
    }
  }

  return lines.join('\n');
}
