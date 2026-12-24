import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  ARL_RISK_RATES,
  PERIOD_META,
  calculateBenefitsAndEmployerCost,
  formatCOP,
  normalizePeriodType,
} from '../lib/payroll.js';

export default function BenefitsAndCostCard({ payroll }) {
  const [arlRiskClass, setArlRiskClass] = useState(1);
  const [exonerated, setExonerated] = useState(true);

  const periodMeta = PERIOD_META[normalizePeriodType(payroll.periodType)];

  const summary = useMemo(
    () => calculateBenefitsAndEmployerCost(payroll, { arlRiskClass, exonerated }),
    [payroll, arlRiskClass, exonerated]
  );

  return (
    <details className="no-print disclosure-card mt-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden group">
      <summary className="list-none flex items-center justify-between gap-3 px-5 py-4 cursor-pointer select-none hover:bg-slate-50/80 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-[-2px]">
        <span className="flex items-center gap-2 min-w-0">
          <ChevronRight
            className="w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 group-open:rotate-90"
            aria-hidden="true"
          />
          <span className="text-sm font-bold text-slate-800">
            Prestaciones sociales y costo empresa
          </span>
        </span>
        <span className="text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200/70 rounded-full px-2.5 py-0.5 tabular-nums whitespace-nowrap">
          {formatCOP(summary.costoTotalEmpresa)}
        </span>
      </summary>

      <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-200/70">
          <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
            <input
              id="employer-exonerated"
              type="checkbox"
              checked={exonerated}
              onChange={(e) => setExonerated(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-700"
            />
            <span>
              {summary.is2027HealthReform
                ? 'Exonerado Art. 114-1 E.T. (≤ 3 SMMLV · marginal)'
                : 'Exonerado Art. 114-1 E.T. (< 10 SMMLV)'}
            </span>
          </label>

          <div className="flex items-center gap-1.5">
            <label htmlFor="arl-risk-select" className="text-slate-600 font-medium">
              ARL:
            </label>
            <select
              id="arl-risk-select"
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

        <div>
          <p className="font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Provisión prestaciones sociales ({periodMeta.provisionScope})
          </p>
          <dl className="divide-y divide-slate-100 tabular-nums">
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">Prima de servicios (8,33%)</dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.prestaciones.prima)}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">Cesantías (8,33%)</dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.prestaciones.cesantias)}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">Intereses a las cesantías (1%)</dt>
              <dd className="font-medium text-slate-900">
                {formatCOP(summary.prestaciones.interesesCesantias)}
              </dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">Vacaciones (4,17% · sin extras/dom.)</dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.prestaciones.vacaciones)}</dd>
            </div>
            <div className="flex justify-between py-1.5 font-semibold text-slate-800">
              <dt>Total prestaciones</dt>
              <dd>{formatCOP(summary.prestaciones.total)}</dd>
            </div>
          </dl>
        </div>

        <div>
          <p className="font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Aportes del empleador (IBC {formatCOP(payroll.ibc)})
          </p>
          <dl className="divide-y divide-slate-100 tabular-nums">
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">
                {summary.exonerationMode === 'marginal_2027'
                  ? 'Salud (15% s/ exceso > 3 SMMLV)'
                  : `Salud (8,5%)${summary.appliesExoneration ? ' · Exonerado' : ''}`}
              </dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.salud)}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">Pensión (12%)</dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.pension)}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">
                ARL ({(summary.arlRate * 100).toFixed(3).replace('.', ',')}%)
              </dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.arl)}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">Caja de compensación (4%)</dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.caja)}</dd>
            </div>
            {!summary.appliesExoneration && (
              <>
                <div className="flex justify-between py-1.5">
                  <dt className="text-slate-600">
                    {summary.exonerationMode === 'marginal_2027'
                      ? 'SENA (3% s/ exceso > 3 SMMLV)'
                      : 'SENA (2%)'}
                  </dt>
                  <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.sena)}</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-slate-600">
                    {summary.exonerationMode === 'marginal_2027'
                      ? 'ICBF (5% s/ exceso > 3 SMMLV)'
                      : 'ICBF (3%)'}
                  </dt>
                  <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.icbf)}</dd>
                </div>
              </>
            )}
            <div className="flex justify-between py-1.5 font-semibold text-slate-800">
              <dt>Total aportes empleador</dt>
              <dd>{formatCOP(summary.aportesEmpleador.total)}</dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-900 text-white px-3.5 py-2.5">
          <span className="font-semibold">Costo total empresa ({periodMeta.provisionScope})</span>
          <span className="text-sm font-extrabold tabular-nums">
            {formatCOP(summary.costoTotalEmpresa)}
          </span>
        </div>
      </div>
    </details>
  );
}
