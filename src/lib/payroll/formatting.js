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

export function buildPlainTextSummary(payroll, startDate, endDate, employerSummary = null) {
  const periodMeta = PERIOD_META[normalizePeriodType(payroll.periodType)];
  const diasPeriodo = payroll.diasPeriodo ?? payroll.diasQuincena;
  const diasBasico = payroll.diasBasicoOrdinario ?? diasPeriodo;
  const diasTransp = payroll.diasTransporte ?? diasPeriodo;
  const isPartTime = payroll.contractType === 'por_dias';
  const isCotizante51 = isPartTime && payroll.socialSecurityScheme === 'cotizante51';
  const modeSuffix = payroll.inputMode === 'totals' ? ' · Totales' : '';
  const contractSuffix = isPartTime ? ' · Trabajo por días' : '';
  const lines = [
    `Desprendible estimado · ${periodMeta.label}${contractSuffix}${modeSuffix} (${startDate} a ${endDate})`,
    isPartTime
      ? `Valor día: ${formatCOP(payroll.dailySalary)} · Días laborados: ${payroll.workedDaysInPeriod} · Días/mes PILA: ${payroll.monthlyWorkedDays}`
      : `Divisor: ${payroll.horasMensuales} h/mes · Valor hora: ${formatCOP(payroll.salaryHour)}`,
    '',
    'DEVENGADO:',
    isPartTime
      ? `- Salario por días laborados (${diasBasico} días): ${formatCOP(payroll.pagoDias)}`
      : `- Salario básico (${diasBasico} días): ${formatCOP(payroll.pagoDias)}`,
  ];

  if (isPartTime && payroll.pagoDescansoDominical > 0) {
    lines.push(
      `- Descanso dominical proporcional +1/6 (${payroll.ordinaryWorkedDaysInPeriod} días ord.): ${formatCOP(payroll.pagoDescansoDominical)}`
    );
  }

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
    `DEDUCCIONES${payroll.ibcFloored && !isPartTime ? ' (IBC piso 1 SMMLV)' : ''}${payroll.ibcCapped ? ' (IBC tope 25 SMMLV)' : ''}${isPartTime && payroll.periodType !== 'mensual' ? ' (retención proporcional)' : ''}:`
  );
  if (isCotizante51) {
    lines.push(`- Salud (0% · Subsidiado/benef.): ${formatCOP(0)}`);
  } else {
    const saludPct = Number(((payroll.saludRate ?? 0.04) * 100).toFixed(1));
    lines.push(`- Salud (${saludPct}%): -${formatCOP(payroll.salud)}`);
  }
  lines.push(
    `- Pensión (4%): ${payroll.pension > 0 ? `-${formatCOP(payroll.pension)}` : formatCOP(0)}`
  );
  if (payroll.fsp > 0) {
    const fspPct = Number((payroll.fspRate * 100).toFixed(1));
    lines.push(`- Fondo de Solidaridad Pensional (${fspPct}%): -${formatCOP(payroll.fsp)}`);
  }
  lines.push(
    `Total deducciones: ${payroll.totalDeducciones > 0 ? `-${formatCOP(payroll.totalDeducciones)}` : formatCOP(0)}`
  );
  lines.push('');
  lines.push(`NETO A PAGAR ESTIMADO: ${formatCOP(payroll.salarioTotal)}`);

  const pilaMensual = employerSummary?.pilaMensual;
  if (isPartTime && pilaMensual) {
    lines.push('');
    lines.push(
      isCotizante51
        ? `PLANILLA PILA MENSUAL (Cotizante 51 · ${payroll.partTimeBracket?.label || `${payroll.monthlyWorkedDays} días`}):`
        : `PLANILLA PILA MENSUAL (Régimen Contributivo · IBC ${formatCOP(pilaMensual.ibc)}):`
    );
    const empParts = [
      `Salud ${formatCOP(pilaMensual.empleado.salud)}`,
      `Pensión ${formatCOP(pilaMensual.empleado.pension)}`,
    ];
    if (pilaMensual.empleado.fsp > 0) {
      empParts.push(`FSP ${formatCOP(pilaMensual.empleado.fsp)}`);
    }
    lines.push(`- Trabajador/mes: ${formatCOP(pilaMensual.empleado.total)} (${empParts.join(', ')})`);

    const emprParts = [];
    if (pilaMensual.empleador.salud > 0) {
      emprParts.push(`Salud ${formatCOP(pilaMensual.empleador.salud)}`);
    }
    emprParts.push(
      `Pensión ${formatCOP(pilaMensual.empleador.pension)}`,
      `CCF ${formatCOP(pilaMensual.empleador.caja)}`,
      `ARL ${formatCOP(pilaMensual.empleador.arl)}${isCotizante51 ? ' s/ 1 SMMLV' : ''}`
    );
    if (pilaMensual.empleador.sena > 0) {
      emprParts.push(`SENA ${formatCOP(pilaMensual.empleador.sena)}`);
    }
    if (pilaMensual.empleador.icbf > 0) {
      emprParts.push(`ICBF ${formatCOP(pilaMensual.empleador.icbf)}`);
    }
    lines.push(
      `- Empleador/mes: ${formatCOP(pilaMensual.empleador.total)} (${emprParts.join(', ')})`
    );
    lines.push(`- Total Planilla PILA/mes: ${formatCOP(pilaMensual.totalPila)}`);
  }

  return lines.join('\n');
}
