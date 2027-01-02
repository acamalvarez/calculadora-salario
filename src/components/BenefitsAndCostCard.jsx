import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  ARL_RISK_RATES,
  PERIOD_META,
  calculateBenefitsAndEmployerCost,
  formatCOP,
  formatPercent,
  normalizePeriodType,
} from '../lib/payroll.js';
import EmployerControls from './ui/EmployerControls.jsx';
import HelpTip from './ui/HelpTip.jsx';
import { HELP_TIPS } from '../lib/guideContent.js';

export default function BenefitsAndCostCard({
  payroll,
  summary: controlledSummary = null,
  arlRiskClass: controlledArlRiskClass,
  onArlRiskClassChange,
  exonerated: controlledExonerated,
  onExoneratedChange,
}) {
  const [localArlRiskClass, setLocalArlRiskClass] = useState(1);
  const [localExonerated, setLocalExonerated] = useState(true);

  const arlRiskClass =
    controlledArlRiskClass !== undefined ? controlledArlRiskClass : localArlRiskClass;
  const exonerated =
    controlledExonerated !== undefined ? controlledExonerated : localExonerated;
  const handleArlChange = onArlRiskClassChange || setLocalArlRiskClass;
  const handleExoneratedChange = onExoneratedChange || setLocalExonerated;

  const periodMeta = PERIOD_META[normalizePeriodType(payroll.periodType)];
  const isPartTime = payroll.contractType === 'por_dias';
  const isCotizante51 = isPartTime && payroll.socialSecurityScheme === 'cotizante51';
  const isPartTimeContributivo = isPartTime && payroll.socialSecurityScheme === 'contributivo';
  const isMonthly = payroll.periodType === 'mensual';

  const localSummary = useMemo(
    () => calculateBenefitsAndEmployerCost(payroll, { arlRiskClass, exonerated }),
    [payroll, arlRiskClass, exonerated]
  );
  const summary = controlledSummary || localSummary;
  const pilaMensual = summary.pilaMensual || null;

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
        {isCotizante51 ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-200/70">
            <span className="text-slate-700 font-medium">
              Cotizante 51: exento de salud, SENA e ICBF
            </span>
            <div className="flex items-center gap-1.5">
              <label htmlFor="arl-risk-select" className="text-slate-600 font-medium">
                ARL:
              </label>
              <select
                id="arl-risk-select"
                value={arlRiskClass}
                onChange={(e) => handleArlChange(Number(e.target.value))}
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
        ) : (
          <EmployerControls
            exonerated={exonerated}
            onExoneratedChange={handleExoneratedChange}
            arlRiskClass={arlRiskClass}
            onArlRiskClassChange={handleArlChange}
            is2027HealthReform={summary.is2027HealthReform}
            exonerationId="employer-exonerated"
            arlId="arl-risk-select"
            exonerationLabelFull
            className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-200/70"
          />
        )}

        {isPartTimeContributivo && exonerated && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
            Nota: Las personas naturales con menos de 2 trabajadores (ej. un hogar con 1 empleada doméstica) no están exoneradas por el Art. 114-1 E.T. parágrafo 2. Desmarca la casilla si aplica.
          </p>
        )}

        <div>
          <div className="flex items-center gap-1.5 mb-1.5">
            <p className="font-bold uppercase tracking-wider text-slate-500">
              Provisión prestaciones sociales ({periodMeta.provisionScope})
            </p>
            <HelpTip
              label="Provisión de prestaciones sociales"
              title={HELP_TIPS.benefitsVsPayslip.title}
            >
              {HELP_TIPS.benefitsVsPayslip.body}
            </HelpTip>
          </div>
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
            {isCotizante51 && pilaMensual
              ? !isMonthly
                ? `Aportes empleador (cuota de ${periodMeta.provisionScope} · PILA mensual ${formatCOP(pilaMensual.empleador.total)})`
                : `Aportes empleador · Cotizante 51 (IBC ${formatCOP(pilaMensual.ibc)} · ARL s/ 1 SMMLV)`
              : `Aportes del empleador (IBC ${formatCOP(payroll.ibc)})`}
          </p>
          <dl className="divide-y divide-slate-100 tabular-nums">
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">
                {isCotizante51
                  ? 'Salud · Exento Cotizante 51'
                  : summary.exonerationMode === 'marginal_2027'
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
                ARL ({formatPercent(summary.arlRate, 3)}
                {isCotizante51
                  ? ' s/ 1 SMMLV'
                  : !isPartTime &&
                      summary.arlIbc !== undefined &&
                      Math.round(summary.arlIbc) !== Math.round(payroll.ibc)
                    ? ' · sin vac./incap.'
                    : ''}
                )
              </dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.arl)}</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-slate-600">
                Caja de compensación (4%
                {!isPartTime &&
                summary.parafiscalesIbc !== undefined &&
                Math.round(summary.parafiscalesIbc) !== Math.round(payroll.ibc)
                  ? ' · sin incap.'
                  : ''}
                )
              </dt>
              <dd className="font-medium text-slate-900">{formatCOP(summary.aportesEmpleador.caja)}</dd>
            </div>
            {isCotizante51 ? (
              <>
                <div className="flex justify-between py-1.5">
                  <dt className="text-slate-600">SENA · Exento Cotizante 51</dt>
                  <dd className="font-medium text-slate-900">{formatCOP(0)}</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-slate-600">ICBF · Exento Cotizante 51</dt>
                  <dd className="font-medium text-slate-900">{formatCOP(0)}</dd>
                </div>
              </>
            ) : (
              !summary.appliesExoneration && (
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
              )
            )}
            <div className="flex justify-between py-1.5 font-semibold text-slate-800">
              <dt>Total aportes empleador</dt>
              <dd>{formatCOP(summary.aportesEmpleador.total)}</dd>
            </div>
          </dl>
        </div>

        {summary.reembolsoIncapacidades > 0 && (
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200/80 px-3.5 py-2 text-emerald-950 tabular-nums">
            <span className="font-medium">
              Reembolso EPS (día 3+) / ARL por incapacidades
            </span>
            <span className="font-bold">-{formatCOP(summary.reembolsoIncapacidades)}</span>
          </div>
        )}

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
