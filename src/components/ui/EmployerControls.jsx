import { ARL_RISK_RATES } from '../../lib/payroll.js';
import { HELP_TIPS } from '../../lib/guideContent.js';
import HelpTip from './HelpTip.jsx';

export default function EmployerControls({
  exonerated,
  onExoneratedChange,
  arlRiskClass,
  onArlRiskClassChange,
  is2027HealthReform,
  exonerationId,
  arlId,
  exonerationLabelFull = true,
  className = '',
}) {
  const exonerationLabel = exonerationLabelFull
    ? is2027HealthReform
      ? 'Exonerado Art. 114-1 E.T. (≤ 3 SMMLV · marginal)'
      : 'Exonerado Art. 114-1 E.T. (< 10 SMMLV)'
    : is2027HealthReform
      ? 'Exonerado Art. 114-1 (≤ 3 SMMLV · marginal)'
      : 'Exonerado Art. 114-1 (< 10 SMMLV)';

  return (
    <div className={className}>
      <div className="inline-flex items-center gap-1.5">
        <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
          <input
            id={exonerationId}
            type="checkbox"
            checked={exonerated}
            onChange={(e) => onExoneratedChange(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-700"
          />
          <span>{exonerationLabel}</span>
        </label>
        <HelpTip label="Exoneración Art. 114-1 E.T." title={HELP_TIPS.exoneration.title}>
          {HELP_TIPS.exoneration.body}
        </HelpTip>
      </div>

      <div className="flex items-center gap-1.5">
        <label htmlFor={arlId} className="text-slate-600 font-medium">
          ARL:
        </label>
        <select
          id={arlId}
          value={arlRiskClass}
          onChange={(e) => onArlRiskClassChange(Number(e.target.value))}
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
  );
}
