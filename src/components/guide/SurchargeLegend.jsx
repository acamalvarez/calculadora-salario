import {
  EXTRA_SCHEDULE_MARKERS,
  SURCHARGE_BADGE_META,
  getSurchargeLiveLabel,
} from '../../lib/guideContent.js';

export default function SurchargeLegend({ payroll, compact = false }) {
  const recargoDom = payroll?.recargoDominicalPercent ?? 90;
  const nightStartHour = payroll?.nightStartHour ?? 19;

  if (compact) {
    return (
      <div className="space-y-3">
        <p className="text-xs text-slate-600">
          Porcentajes vigentes para este periodo (nocturno desde las{' '}
          <strong className="text-slate-800 tabular-nums">{nightStartHour}:00</strong>, recargo dominical/festivo{' '}
          <strong className="text-slate-800 tabular-nums">{recargoDom}%</strong>):
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {SURCHARGE_BADGE_META.map((item) => (
            <li
              key={item.key}
              className="flex items-start gap-2 rounded-lg bg-slate-50/80 border border-slate-200/70 px-2.5 py-2"
            >
              <span
                className={`shrink-0 inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${item.cls}`}
              >
                {item.short}
              </span>
              <span className="min-w-0 text-slate-600 leading-snug">
                <strong className="text-slate-800">{item.title}</strong>{' '}
                <span className="text-slate-500 tabular-nums">
                  ({getSurchargeLiveLabel(item.formulaType, recargoDom)})
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600">
          {EXTRA_SCHEDULE_MARKERS.map((marker) => (
            <span key={marker.badge} className="inline-flex items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-semibold ${marker.cls}`}
              >
                {marker.badge}
              </span>
              <span>{marker.title}</span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        En el modo <strong className="text-slate-800">Calendario diario</strong>, cada fila muestra etiquetas de colores según las horas detectadas. Los porcentajes mostrados se actualizan con el periodo activo (nocturno desde las{' '}
        <strong className="text-slate-800 tabular-nums">{nightStartHour}:00</strong> · dominical/festivo{' '}
        <strong className="text-slate-800 tabular-nums">{recargoDom}%</strong>).
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {SURCHARGE_BADGE_META.map((item) => (
          <div
            key={item.key}
            className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 flex items-start gap-3"
          >
            <span
              className={`shrink-0 inline-flex items-center justify-center min-w-12 rounded-md border px-2 py-1 text-xs font-bold tabular-nums ${item.cls}`}
            >
              {item.short}
            </span>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                <span className="text-xs font-semibold text-sky-800 tabular-nums">
                  {getSurchargeLiveLabel(item.formulaType, recargoDom)}
                  {item.isSurchargeOnly ? ' adicional' : ' del valor hora'}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">{item.when}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {EXTRA_SCHEDULE_MARKERS.map((marker) => (
          <div
            key={marker.badge}
            className="rounded-xl border border-slate-200/80 bg-white p-3.5 flex items-start gap-3"
          >
            <span
              className={`shrink-0 inline-flex items-center rounded-md border px-2 py-1 text-xs font-semibold whitespace-nowrap ${marker.cls}`}
            >
              {marker.badge}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">{marker.title}</p>
              <p className="text-xs leading-relaxed text-slate-600 mt-0.5">
                {marker.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
