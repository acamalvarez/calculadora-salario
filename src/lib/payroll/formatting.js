import { PERIOD_META, normalizePeriodType } from './periods.js';
import { formatHours } from './shifts.js';

export const HOUR_CATEGORY_LABELS = {
  recargo_nocturno: 'Recargo nocturno',
  extra_diurna: 'Hora extra diurna',
  extra_nocturna: 'Hora extra nocturna',
  dominical_diurna: 'Dominical / festivo diurno',
  extra_dominical_diurna: 'Extra dominical / festivo diurno',
  dominical_nocturna: 'Dominical / festivo nocturno',
  extra_dominical_nocturna: 'Extra dominical / festivo nocturno',
};

export function formatCOPInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Number(digits));
}

export function parseCOPInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return String(Number(digits));
}

export function formatCOP(amount) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Math.round(Number.isFinite(amount) ? amount : 0));
}

export function formatSignedCOP(value) {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  if (rounded === 0) return formatCOP(0);
  return rounded > 0 ? `+${formatCOP(rounded)}` : `-${formatCOP(Math.abs(rounded))}`;
}

export function formatSignedHours(value) {
  const num = Number.isFinite(value) ? value : 0;
  if (Math.abs(num) < 0.01) return '0 h';
  return `${num > 0 ? '+' : '-'}${formatHours(Math.abs(num))} h`;
}

export function formatPercent(rate, decimals = 1) {
  const numeric = Number.isFinite(rate) ? rate : 0;
  return `${(numeric * 100).toFixed(decimals).replace('.', ',')}%`;
}

export function buildPlainTextSummary(payroll, startDate, endDate) {
  const periodMeta = PERIOD_META[normalizePeriodType(payroll.periodType)];
  const diasPeriodo = payroll.diasPeriodo ?? payroll.diasQuincena;
  const diasBasico = payroll.diasBasicoOrdinario ?? diasPeriodo;
  const diasTransp = payroll.diasTransporte ?? diasPeriodo;
  const modeSuffix = payroll.inputMode === 'totals' ? ' · Totales' : '';
  const lines = [
    `Desprendible estimado · ${periodMeta.label}${modeSuffix} (${startDate} a ${endDate})`,
    `Divisor: ${payroll.horasMensuales} h/mes · Valor hora: ${formatCOP(payroll.salaryHour)}`,
    '',
    'DEVENGADO:',
    `- Salario básico (${diasBasico} días): ${formatCOP(payroll.pagoDias)}`,
  ];

  if (payroll.pagoIncapEps > 0) {
    lines.push(
      `- Incapacidad EPS (${payroll.novedades.incapacidadEps} días): ${formatCOP(payroll.pagoIncapEps)}`
    );
  }
  if (payroll.pagoIncapArl > 0) {
    lines.push(
      `- Incapacidad ARL (${payroll.novedades.incapacidadArl} días): ${formatCOP(payroll.pagoIncapArl)}`
    );
  }
  if (payroll.pagoVacaciones > 0) {
    lines.push(
      `- Vacaciones (${payroll.novedades.vacaciones} días): ${formatCOP(payroll.pagoVacaciones)}`
    );
  }

  for (const [key, label] of Object.entries(HOUR_CATEGORY_LABELS)) {
    const count = payroll.sumTotalTipoHora[key];
    if (count > 0) {
      lines.push(`- ${label} (${formatHours(count)} h): ${formatCOP(payroll.pagoPorTipoHora[key])}`);
    }
  }

  if (payroll.compensatorio > 0) {
    const modeLabel =
      payroll.compensatorioMode === 'ocasional' ? 'ocasional, Art. 180' : 'habitual, Art. 181';
    lines.push(
      `- Ajuste compensatorio (${modeLabel}, -${formatHours(payroll.compensatorio)} h): -${formatCOP(payroll.valorHorasCompensatorio)}`
    );
  }

  if (payroll.pagoDiasTransporte > 0) {
    lines.push(`- Auxilio de transporte (${diasTransp} días): ${formatCOP(payroll.pagoDiasTransporte)}`);
  }

  lines.push(`Total devengado: ${formatCOP(payroll.totalDevengado)}`);
  lines.push('');
  lines.push(
    `DEDUCCIONES${payroll.ibcCapped ? ' (IBC tope 25 SMMLV)' : ''}:`
  );
  const saludPct = Number(((payroll.saludRate ?? 0.04) * 100).toFixed(1));
  lines.push(`- Salud (${saludPct}%): -${formatCOP(payroll.salud)}`);
  lines.push(`- Pensión (4%): -${formatCOP(payroll.pension)}`);
  if (payroll.fsp > 0) {
    const fspPct = Number((payroll.fspRate * 100).toFixed(1));
    lines.push(`- Fondo de Solidaridad Pensional (${fspPct}%): -${formatCOP(payroll.fsp)}`);
  }
  lines.push(`Total deducciones: -${formatCOP(payroll.totalDeducciones)}`);
  lines.push('');
  lines.push(`NETO A PAGAR ESTIMADO: ${formatCOP(payroll.salarioTotal)}`);

  return lines.join('\n');
}
