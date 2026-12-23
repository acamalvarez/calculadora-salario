import { useState } from 'react';
import { Copy, Check, Printer } from 'lucide-react';
import {
  HOUR_CATEGORY_LABELS,
  formatCOP,
  formatHours,
  buildPlainTextSummary,
} from '../lib/payroll.js';

export default function PayslipCard({ payroll, startDate, endDate }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const summary = buildPlainTextSummary(payroll, startDate, endDate);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard API is unavailable
      setCopied(false);
    }
  }

  return (
    <aside
      aria-labelledby="payslip-heading"
      className="print-only-full bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden"
    >
      <div className="bg-slate-900 text-white px-6 py-5">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Neto a pagar estimado
        </p>
        <p
          id="net-salary-display"
          className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums"
        >
          {formatCOP(payroll.salarioTotal)}
        </p>
        <p className="mt-2 text-xs text-slate-300 tabular-nums">
          Periodo: {startDate} a {endDate} · {payroll.diasQuincena} días comerciales
        </p>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100 text-xs text-slate-500">
          <span>
            Ordinarias diurnas:{' '}
            <strong className="text-slate-800">{formatHours(payroll.sumTotalTipoHora.ordinaria)} h</strong>
          </span>
          <span>
            Valor hora: <strong className="text-slate-800 tabular-nums">{formatCOP(payroll.salaryHour)}</strong>
          </span>
        </div>

        <h2 id="payslip-heading" className="sr-only">
          Desprendible de pago estimado
        </h2>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-200">
              <th className="pb-2">Concepto</th>
              <th className="pb-2 text-right">Cant.</th>
              <th className="pb-2 text-right">Valor</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            <tr className="bg-slate-50/80">
              <td colSpan={3} className="py-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Devengado
              </td>
            </tr>

            <tr>
              <td className="py-2.5 text-slate-700">Salario básico quincenal</td>
              <td className="py-2.5 text-right text-slate-500 tabular-nums whitespace-nowrap">
                {payroll.diasQuincena} días
              </td>
              <td className="py-2.5 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                {formatCOP(payroll.pagoDias)}
              </td>
            </tr>

            {Object.entries(HOUR_CATEGORY_LABELS).map(([key, label]) => {
              const count = payroll.sumTotalTipoHora[key];
              if (count <= 0) return null;
              return (
                <tr key={key}>
                  <td className="py-2.5 text-slate-700">{label}</td>
                  <td className="py-2.5 text-right text-slate-500 tabular-nums whitespace-nowrap">
                    {formatHours(count)} h
                  </td>
                  <td className="py-2.5 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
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
                <td className="py-2.5 text-right text-rose-700 tabular-nums whitespace-nowrap">
                  -{formatHours(payroll.compensatorio)} h
                </td>
                <td className="py-2.5 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                  -{formatCOP(payroll.valorHorasCompensatorio)}
                </td>
              </tr>
            )}

            {payroll.pagoDiasTransporte > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">Auxilio de transporte</td>
                <td className="py-2.5 text-right text-slate-500 tabular-nums whitespace-nowrap">
                  {payroll.diasQuincena} días
                </td>
                <td className="py-2.5 text-right font-medium text-slate-900 tabular-nums whitespace-nowrap">
                  {formatCOP(payroll.pagoDiasTransporte)}
                </td>
              </tr>
            )}

            <tr className="bg-slate-50/60 font-semibold">
              <td colSpan={2} className="py-2.5 text-slate-800">
                Total devengado (Bruto)
              </td>
              <td className="py-2.5 text-right text-slate-900 tabular-nums whitespace-nowrap">
                {formatCOP(payroll.totalDevengado)}
              </td>
            </tr>

            <tr className="bg-slate-50/80">
              <td colSpan={3} className="py-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                Deducciones (IBC {formatCOP(payroll.ibc)}
                {payroll.ibcCapped ? ' · tope 25 SMMLV' : ''})
              </td>
            </tr>

            <tr>
              <td className="py-2.5 text-slate-700">Salud</td>
              <td className="py-2.5 text-right text-slate-500 tabular-nums">4%</td>
              <td className="py-2.5 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                -{formatCOP(payroll.salud)}
              </td>
            </tr>

            <tr>
              <td className="py-2.5 text-slate-700">Pensión</td>
              <td className="py-2.5 text-right text-slate-500 tabular-nums">4%</td>
              <td className="py-2.5 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                -{formatCOP(payroll.pension)}
              </td>
            </tr>

            {payroll.fsp > 0 && (
              <tr>
                <td className="py-2.5 text-slate-700">Fondo de Solidaridad Pensional</td>
                <td className="py-2.5 text-right text-slate-500 tabular-nums">
                  {Number((payroll.fspRate * 100).toFixed(1))}%
                </td>
                <td className="py-2.5 text-right font-medium text-rose-700 tabular-nums whitespace-nowrap">
                  -{formatCOP(payroll.fsp)}
                </td>
              </tr>
            )}

            <tr className="bg-slate-50/60 font-semibold">
              <td colSpan={2} className="py-2.5 text-slate-800">
                Total deducciones
              </td>
              <td className="py-2.5 text-right text-rose-700 tabular-nums whitespace-nowrap">
                -{formatCOP(payroll.totalDeducciones)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="no-print mt-5 pt-4 border-t border-slate-100 flex gap-2.5">
          <button
            id="btn-copy-summary"
            type="button"
            onClick={handleCopy}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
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

          <button
            id="btn-print-payslip"
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
