import { PERIOD_META, formatHours, normalizePeriodType } from '../lib/payroll.js';
import { HELP_TIPS } from '../lib/guideContent.js';
import HelpTip from './ui/HelpTip.jsx';

export default function CompensatorioSection({
  periodType = 'quincenal',
  compensatorio,
  compensatorioMode,
  onCompensatorioChange,
  onCompensatorioModeChange,
  totalHorasDominicales,
  compensatorioError,
}) {
  const periodMeta = PERIOD_META[normalizePeriodType(periodType)];

  return (
    <div className="mt-5 pt-5 border-t border-slate-200/80 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="compensatorioValue"
              className="block text-sm font-semibold text-slate-800"
            >
              Horas dominicales/festivas con día compensatorio
            </label>
            <HelpTip label="día compensatorio" title={HELP_TIPS.compensatorio.title}>
              {HELP_TIPS.compensatorio.body}
            </HelpTip>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Registradas {periodMeta.inThisNoun}:{' '}
            <strong className="text-slate-700">{formatHours(totalHorasDominicales)} h</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <label htmlFor="compensatorioMode" className="sr-only">
            Tipo de descanso compensatorio
          </label>
          <select
            id="compensatorioMode"
            value={compensatorioMode}
            onChange={(e) => onCompensatorioModeChange(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
          >
            <option value="habitual">Habitual (Art. 181 · conserva recargo)</option>
            <option value="ocasional">Ocasional (Art. 180 · reemplaza recargo)</option>
          </select>
          <input
            id="compensatorioValue"
            type="number"
            min="0"
            max={totalHorasDominicales}
            step="0.5"
            value={compensatorio}
            aria-invalid={Boolean(compensatorioError)}
            aria-describedby={compensatorioError ? 'compensatorio-error' : undefined}
            onChange={(e) => onCompensatorioChange(e.target.value)}
            className="w-20 sm:w-24 shrink-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
          />
        </div>
      </div>
      {compensatorioError && (
        <p
          id="compensatorio-error"
          role="alert"
          className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
        >
          {compensatorioError}
        </p>
      )}
    </div>
  );
}
