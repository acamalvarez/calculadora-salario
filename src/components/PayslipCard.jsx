import { Copy, Check, Printer, Share2 } from 'lucide-react';
import {
  HOUR_CATEGORY_LABELS,
  MANUAL_HOUR_KEYS,
  PERIOD_META,
  formatCOP,
  formatHalfHour,
  formatHours,
  getNetWorkedHours,
  crossesMidnight,
  buildPlainTextSummary,
  normalizePeriodType,
} from '../lib/payroll.js';
import { HELP_TIPS } from '../lib/guideContent.js';
import { useClipboardFeedback } from '../hooks/useClipboardFeedback.js';
import HelpTip from './ui/HelpTip.jsx';

export default function PayslipCard({
  payroll,
  employerSummary = null,
  startDate,
  endDate,
  days = [],
  onGetShareUrl,
}) {
  const { copied, copy: copySummary } = useClipboardFeedback(2000);
  const { copied: shared, copy: copyShareUrl } = useClipboardFeedback(2000);

  const periodMeta = PERIOD_META[normalizePeriodType(payroll.periodType)];
  const diasPeriodo = payroll.diasPeriodo ?? payroll.diasQuincena;
  const isTotalsMode = payroll.inputMode === 'totals';
  const isPartTime = payroll.contractType === 'por_dias';
  const isCotizante51 = isPartTime && payroll.socialSecurityScheme === 'cotizante51';
  const isMonthly = payroll.periodType === 'mensual';
  const totalSurchargeHours = MANUAL_HOUR_KEYS.reduce(
    (sum, key) => sum + (payroll.sumTotalTipoHora[key] || 0),
    0
  );
  const pilaMensual = employerSummary?.pilaMensual || null;

  const contributivoReasonText =
    payroll.contributivoReason === 'earns_smmlv_or_more'
      ? 'El ingreso mensual proyectado iguala o supera 1 SMMLV, por lo que aplica cotización plena.'
      : payroll.contributivoReason === 'no_subsidized_health'
        ? 'Sin cobertura en Régimen Subsidiado (Sisbén) o beneficiario, aplica Régimen Contributivo pleno.'
        : payroll.contributivoReason === 'full_month_days'
          ? 'Con 30 días laborados en el mes no aplica cotización por semanas; corresponde mes completo.'
          : null;

  function handleCopy() {
    const summary = buildPlainTextSummary(payroll, startDate, endDate, employerSummary);
    copySummary(summary);
  }

  function handleShare() {
    if (!onGetShareUrl) return;
    copyShareUrl(onGetShareUrl());
  }

  const workedDays = days.filter((d) => d.worked !== false && getNetWorkedHours(d) > 0);
  const compactPrint = workedDays.length > 16;
  const printCellPy = compactPrint ? 'py-0.5' : 'py-1';

  return (
    <aside
      id="payslip-section"
      aria-labelledby="payslip-heading"
      className="print-only-full bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden"
    >
      <div className="hidden print:block px-6 pt-5 pb-3 border-b border-slate-200">
        <p className="text-base font-extrabold text-slate-900">
          Calculadora de Salario · Liquidación {periodMeta.label}
          {isPartTime ? ' · Trabajo por días' : ''} · Colombia
        </p>
        <p className="text-xs text-slate-500">
          Desprendible estimado ({startDate} a {endDate}) · CST, Ley 2101 de 2021 y Ley 2466 de 2025
        </p>
      </div>

      <div className="bg-slate-900 text-white px-6 py-5 print:bg-white print:text-slate-900 print:border-b print:border-slate-200">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400 print:text-slate-500">
          Neto a pagar estimado · {periodMeta.label}
          {isPartTime ? ' (Por días)' : ''}
        </p>
        <p
          id="net-salary-display"
          aria-live="polite"
          className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums"
        >
          {formatCOP(payroll.salarioTotal)}
        </p>
        <p className="mt-2 text-xs text-slate-300 print:text-slate-600 tabular-nums">
          {isPartTime ? (
            <>
              Periodo: {startDate} a {endDate} · {payroll.workedDaysInPeriod}{' '}
              {payroll.workedDaysInPeriod === 1 ? 'día laborado' : 'días laborados'}
              {!isMonthly ? ` · ${payroll.monthlyWorkedDays} d/mes PILA` : ''}
            </>
          ) : (
            <>
              Periodo: {startDate} a {endDate} · {diasPeriodo} días comerciales
            </>
          )}
        </p>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100 text-xs text-slate-500">
          <span>
            {isTotalsMode ? (
              <>
                Extras / recargos:{' '}
                <strong className="text-slate-800">{formatHours(totalSurchargeHours)} h</strong>
              </>
            ) : (
              <>
                Ordinarias diurnas:{' '}
                <strong className="text-slate-800">{formatHours(payroll.sumTotalTipoHora.ordinaria)} h</strong>
              </>
            )}
          </span>
          <span>
            {isPartTime ? (
              <>
                Valor día:{' '}
                <strong className="text-slate-800 tabular-nums">{formatCOP(payroll.dailySalary)}</strong>
              </>
            ) : (
              <>
                Valor hora:{' '}
                <strong className="text-slate-800 tabular-nums">{formatCOP(payroll.salaryHour)}</strong>
              </>
            )}
          </span>
        </div>

        <h2 id="payslip-heading" className="sr-only">
          Desprendible de pago estimado
        </h2>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-200">
              <th scope="col" className="pb-2">Concepto</th>
              <th scope="col" className="pb-2 pl-3 text-right">Cant.</th>
              <th scope="col" className="pb-2 pl-3 text-right">Valor</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            <tr className="bg-slate-50/80">
              <th scope="colgroup" colSpan={3} className="text-left py-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Devengado
              </th>
            </tr>

            <tr>
              <td className="py-2.5 text-slate-700">
                {isPartTime ? 'Salario por días laborados' : periodMeta.basicLabel}
              </td>
              <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                {payroll.diasBasicoOrdinario ?? diasPeriodo}{' '}
                {(payroll.diasBasicoOrdinario ?? diasPeriodo) === 1 ? 'día' : 'días'}
              </td>
              <td className="py-2.5 pl-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                {formatCOP(payroll.pagoDias)}
              </td>
            </tr>

            {isPartTime && payroll.pagoDescansoDominical > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">
                  Descanso dominical proporcional (+1/6)
                </td>
                <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                  {payroll.ordinaryWorkedDaysInPeriod}{' '}
                  {payroll.ordinaryWorkedDaysInPeriod === 1 ? 'día ord.' : 'días ord.'}
                </td>
                <td className="py-2.5 pl-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                  {formatCOP(payroll.pagoDescansoDominical)}
                </td>
              </tr>
            )}

            {payroll.pagoIncapEps > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">Incapacidad EPS (66,67%)</td>
                <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                  {payroll.novedades.incapacidadEps} días
                </td>
                <td className="py-2.5 pl-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                  {formatCOP(payroll.pagoIncapEps)}
                </td>
              </tr>
            )}

            {payroll.pagoIncapArl > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">Incapacidad ARL (100%)</td>
                <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                  {payroll.novedades.incapacidadArl} días
                </td>
                <td className="py-2.5 pl-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                  {formatCOP(payroll.pagoIncapArl)}
                </td>
              </tr>
            )}

            {payroll.pagoVacaciones > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">Vacaciones</td>
                <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                  {payroll.novedades.vacaciones} días
                </td>
                <td className="py-2.5 pl-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                  {formatCOP(payroll.pagoVacaciones)}
                </td>
              </tr>
            )}

            {Object.entries(HOUR_CATEGORY_LABELS).map(([key, label]) => {
              const count = payroll.sumTotalTipoHora[key];
              if (count <= 0) return null;
              return (
                <tr key={key}>
                  <td className="py-2.5 text-slate-700">{label}</td>
                  <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                    {formatHours(count)} h
                  </td>
                  <td className="py-2.5 pl-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCOP(payroll.pagoPorTipoHora[key])}
                  </td>
                </tr>
              );
            })}

            {payroll.compensatorio > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">
                  Ajuste compensatorio ({payroll.compensatorioMode === 'ocasional' ? 'Art. 180' : 'Art. 181'})
                </td>
                <td className="py-2.5 pl-3 text-right text-rose-700 tabular-nums whitespace-nowrap">
                  -{formatHours(payroll.compensatorio)} h
                </td>
                <td className="py-2.5 pl-3 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                  -{formatCOP(payroll.valorHorasCompensatorio)}
                </td>
              </tr>
            )}

            {payroll.pagoDiasTransporte > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">Auxilio de transporte</td>
                <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                  {payroll.diasTransporte ?? diasPeriodo}{' '}
                  {(payroll.diasTransporte ?? diasPeriodo) === 1 ? 'día' : 'días'}
                </td>
                <td className="py-2.5 pl-3 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                  {formatCOP(payroll.pagoDiasTransporte)}
                </td>
              </tr>
            )}

            <tr className="bg-slate-50/60 font-semibold">
              <td colSpan={2} className="py-2.5 text-slate-800">
                Total devengado (Bruto)
              </td>
              <td className="py-2.5 pl-3 text-right text-slate-900 tabular-nums whitespace-nowrap">
                {formatCOP(payroll.totalDevengado)}
              </td>
            </tr>

            <tr className="bg-slate-50/80">
              <th scope="colgroup" colSpan={3} className="text-left py-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                <span className="inline-flex items-center gap-1.5 flex-wrap">
                  <span>
                    Deducciones (IBC {formatCOP(payroll.ibc)}
                    {payroll.ibcFloored && !isPartTime ? ' · piso 1 SMMLV' : ''}
                    {payroll.ibcCapped ? ' · tope 25 SMMLV' : ''}
                    {isPartTime && !isMonthly ? ' · retención proporcional' : ''})
                  </span>
                  <HelpTip label="Ingreso Base de Cotización (IBC)" title={HELP_TIPS.ibc.title}>
                    {HELP_TIPS.ibc.body}
                  </HelpTip>
                </span>
              </th>
            </tr>

            <tr>
              <td className="py-2.5 text-slate-700">
                Salud
                {isCotizante51 && (
                  <span className="ml-1.5 text-[11px] text-slate-500">· Subsidiado / benef.</span>
                )}
                {!isCotizante51 && payroll.is2027HealthReform && (payroll.saludRate ?? 0.04) > 0.04 && (
                  <span className="ml-1.5 text-[11px] text-slate-400">· Ley Rescate 2027</span>
                )}
              </td>
              <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums">
                {isCotizante51 ? '0%' : `${Number(((payroll.saludRate ?? 0.04) * 100).toFixed(1))}%`}
              </td>
              <td className="py-2.5 pl-3 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                {payroll.salud > 0 ? `-${formatCOP(payroll.salud)}` : formatCOP(0)}
              </td>
            </tr>

            <tr>
              <td className="py-2.5 text-slate-700">Pensión</td>
              <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums">4%</td>
              <td className="py-2.5 pl-3 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                {payroll.pension > 0 ? `-${formatCOP(payroll.pension)}` : formatCOP(0)}
              </td>
            </tr>

            {payroll.fsp > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">Fondo de Solidaridad Pensional</td>
                <td className="py-2.5 pl-3 text-right text-slate-500 tabular-nums">
                  {Number((payroll.fspRate * 100).toFixed(1))}%
                </td>
                <td className="py-2.5 pl-3 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                  -{formatCOP(payroll.fsp)}
                </td>
              </tr>
            )}

            <tr className="bg-slate-50/60 font-semibold">
              <td colSpan={2} className="py-2.5 text-slate-800">
                Total deducciones
              </td>
              <td className="py-2.5 pl-3 text-right text-rose-700 tabular-nums whitespace-nowrap">
                {payroll.totalDeducciones > 0 ? `-${formatCOP(payroll.totalDeducciones)}` : formatCOP(0)}
              </td>
            </tr>
          </tbody>
        </table>

        {isPartTime && (
          <div
            id="monthly-pila-card"
            className="mt-5 rounded-xl border border-sky-200/90 bg-sky-50/50 p-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-950">
                Seguridad social mensual (Planilla PILA)
              </h3>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  payroll.socialSecurityScheme === 'cotizante51'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : payroll.socialSecurityScheme === 'contributivo'
                      ? 'bg-amber-50 text-amber-900 border-amber-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                {payroll.socialSecurityScheme === 'cotizante51'
                  ? 'Cotizante 51 · Por semanas'
                  : payroll.socialSecurityScheme === 'contributivo'
                    ? 'Régimen Contributivo'
                    : 'Sin días laborados'}
              </span>
            </div>

            {payroll.socialSecurityScheme === 'none' || !pilaMensual ? (
              <p className="text-slate-600">
                Marca al menos un día trabajado (o ingresa días trabajados al mes) para estimar la Planilla PILA mensual.
              </p>
            ) : (
              <>
                <p className="text-sky-950/90 leading-relaxed mb-3">
                  {isCotizante51 && payroll.partTimeBracket ? (
                    <>
                      <strong>{payroll.monthlyWorkedDays} días/mes</strong> → {payroll.partTimeBracket.label}.{' '}
                      IBC Pensión/CCF: <strong className="tabular-nums">{formatCOP(pilaMensual.ibc)}</strong> ·{' '}
                      IBC ARL: <strong className="tabular-nums">{formatCOP(pilaMensual.arlIbc)}</strong> (1 SMMLV completo, Decreto 1072/2015).
                    </>
                  ) : (
                    <>
                      {contributivoReasonText}{' '}
                      IBC mensual: <strong className="tabular-nums">{formatCOP(pilaMensual.ibc)}</strong>
                      {payroll.monthlyPila?.ibcFlooredToSmmlv ? ' (piso legal 1 SMMLV)' : ''}.
                    </>
                  )}
                </p>

                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="text-left text-[11px] font-semibold text-sky-900/70 border-b border-sky-200/80">
                      <th scope="col" className="pb-1.5">Aporte mensual</th>
                      <th scope="col" className="pb-1.5 text-right">Trabajador</th>
                      <th scope="col" className="pb-1.5 text-right">Empleador</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-200/60">
                    <tr>
                      <td className="py-1.5 text-slate-700">
                        Salud {isCotizante51 ? '(Subsidiado / benef.)' : ''}
                      </td>
                      <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleado.salud)}</td>
                      <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleador.salud)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-slate-700">Pensión (4% / 12%)</td>
                      <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleado.pension)}</td>
                      <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleador.pension)}</td>
                    </tr>
                    {pilaMensual.empleado.fsp > 0 && (
                      <tr>
                        <td className="py-1.5 text-slate-700">FSP</td>
                        <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleado.fsp)}</td>
                        <td className="py-1.5 text-right text-slate-500">—</td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-1.5 text-slate-700">Caja de compensación (4%)</td>
                      <td className="py-1.5 text-right text-slate-500">—</td>
                      <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleador.caja)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-slate-700">
                        ARL ({Number(((employerSummary?.arlRate ?? 0.00522) * 100).toFixed(3)).toString().replace('.', ',')}%)
                      </td>
                      <td className="py-1.5 text-right text-slate-500">—</td>
                      <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleador.arl)}</td>
                    </tr>
                    {(pilaMensual.empleador.sena > 0 || pilaMensual.empleador.icbf > 0) && (
                      <>
                        <tr>
                          <td className="py-1.5 text-slate-700">SENA</td>
                          <td className="py-1.5 text-right text-slate-500">—</td>
                          <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleador.sena)}</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-slate-700">ICBF</td>
                          <td className="py-1.5 text-right text-slate-500">—</td>
                          <td className="py-1.5 text-right text-slate-700">{formatCOP(pilaMensual.empleador.icbf)}</td>
                        </tr>
                      </>
                    )}
                    <tr className="font-bold text-slate-900">
                      <td className="pt-2">Totales mensuales</td>
                      <td className="pt-2 text-right">{formatCOP(pilaMensual.empleado.total)}</td>
                      <td className="pt-2 text-right">{formatCOP(pilaMensual.empleador.total)}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-2.5 flex items-center justify-between rounded-lg bg-white border border-sky-200/80 px-3 py-2 font-bold text-sky-950">
                  <span>Total Planilla PILA / mes</span>
                  <span className="tabular-nums">{formatCOP(pilaMensual.totalPila)}</span>
                </div>

                {!isMonthly && (
                  <p className="mt-2 text-[11px] text-sky-900/80">
                    La planilla se paga una vez al mes. En el desprendible {periodMeta.label.toLowerCase()} de arriba ya se descontó la retención proporcional del trabajador ({formatCOP(payroll.totalDeducciones)}).
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {!isTotalsMode && workedDays.length > 0 && (
          <div className={`hidden print:block ${compactPrint ? 'mt-4 pt-3' : 'mt-6 pt-4'} border-t border-slate-200`}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
              Detalle de turnos laborados ({workedDays.length} días)
            </h3>
            <table className={`w-full ${compactPrint ? 'text-[11px]' : 'text-xs'}`}>
              <thead>
                <tr className="text-left text-slate-500 border-b border-slate-200">
                  <th scope="col" className={printCellPy}>Fecha</th>
                  <th scope="col" className={printCellPy}>Horario</th>
                  <th scope="col" className={`${printCellPy} text-right`}>Alm.</th>
                  <th scope="col" className={`${printCellPy} text-right`}>Neto</th>
                  <th scope="col" className={`${printCellPy} text-right`}>Recargos / Extras</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {workedDays.map((day) => {
                  const bd = payroll.dayBreakdowns?.[day.date];
                  const nextDayTag = crossesMidnight(day.startHour, day.endHour) ? ' (+1d)' : '';
                  return (
                    <tr key={day.date}>
                      <td className={`${printCellPy} text-slate-700`}>
                        {day.date}
                        {day.holidayName
                          ? ` · ${day.holidayName}`
                          : (day.isMandatoryRestDay ?? day.isSunday)
                            ? day.isSunday
                              ? ' · Dom'
                              : ' · Desc. oblig.'
                            : ''}
                      </td>
                      <td className={`${printCellPy} text-slate-700`}>
                        {formatHalfHour(day.startHour)}–{formatHalfHour(day.endHour)}{nextDayTag}
                      </td>
                      <td className={`${printCellPy} text-right text-slate-500`}>{formatHours(day.lunchHours)} h</td>
                      <td className={`${printCellPy} text-right font-medium text-slate-800`}>
                        {formatHours(getNetWorkedHours(day))} h
                      </td>
                      <td className={`${printCellPy} text-right text-slate-800`}>
                        {bd && bd.extraPay > 0 ? formatCOP(bd.extraPay) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="no-print mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
          <button
            id="btn-copy-summary"
            type="button"
            onClick={handleCopy}
            className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copiar resumen</span>
              </>
            )}
          </button>

          {onGetShareUrl && (
            <button
              id="btn-share-link"
              type="button"
              onClick={handleShare}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold px-3.5 py-2.5 transition-colors cursor-pointer"
            >
              {shared ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>Compartir</span>
                </>
              )}
            </button>
          )}

          <button
            id="btn-print-payslip"
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold px-3.5 py-2.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Imprimir</span>
          </button>
        </div>
        <span className="sr-only" aria-live="polite">
          {copied ? 'Resumen copiado al portapapeles.' : shared ? 'Enlace compartido copiado al portapapeles.' : ''}
        </span>
      </div>
    </aside>
  );
}
