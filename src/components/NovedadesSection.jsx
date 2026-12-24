import { ChevronRight } from 'lucide-react';

const NOVEDAD_FIELDS = [
  { id: 'nov-ausencia', key: 'ausenciaNoRemunerada', label: 'Ausencia no rem. (días)' },
  { id: 'nov-eps', key: 'incapacidadEps', label: 'Incap. EPS 66,7% (días)' },
  { id: 'nov-arl', key: 'incapacidadArl', label: 'Incap. ARL 100% (días)' },
  { id: 'nov-vacaciones', key: 'vacaciones', label: 'Vacaciones (días)' },
];

export default function NovedadesSection({
  novedades,
  onUpdateNovedad,
  novedadesError,
  maxCommercialDays,
}) {
  if (!novedades || !onUpdateNovedad) return null;

  const activeNovedadesDays = NOVEDAD_FIELDS.reduce(
    (sum, field) => sum + (Number(novedades[field.key]) || 0),
    0
  );

  return (
    <details
      open={activeNovedadesDays > 0 || Boolean(novedadesError)}
      className="disclosure-card mt-5 pt-4 border-t border-slate-200/80 group"
    >
      <summary className="list-none flex items-center justify-between gap-2 cursor-pointer select-none py-1 text-sm font-semibold text-slate-800">
        <span className="flex items-center gap-1.5">
          <ChevronRight
            className="w-4 h-4 text-slate-400 transition-transform duration-200 group-open:rotate-90"
            aria-hidden="true"
          />
          <span>Novedades del periodo (ausencias, incapacidades, vacaciones)</span>
        </span>
        {activeNovedadesDays > 0 && (
          <span className="text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200/70 rounded-full px-2 py-0.5 tabular-nums">
            {activeNovedadesDays} d
          </span>
        )}
      </summary>

      <div className="mt-3 space-y-3">
        <p className="text-xs text-slate-500">
          Los días registrados como novedad no causan auxilio de transporte (máx. {maxCommercialDays} días comerciales).
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {NOVEDAD_FIELDS.map((field) => (
            <div key={field.key}>
              <label htmlFor={field.id} className="block text-xs font-medium text-slate-700 mb-1">
                {field.label}
              </label>
              <input
                id={field.id}
                type="number"
                min="0"
                max={maxCommercialDays}
                step="1"
                value={novedades[field.key]}
                onChange={(e) => onUpdateNovedad(field.key, e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
              />
            </div>
          ))}
        </div>
        {novedadesError && (
          <p
            role="alert"
            className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
          >
            {novedadesError}
          </p>
        )}
      </div>
    </details>
  );
}
