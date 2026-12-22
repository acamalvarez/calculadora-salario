import { Sun, Sunset, Moon, RotateCcw } from 'lucide-react';

const PRESETS = [
  { id: 'preset-morning', label: 'Mañana', detail: '06:00', startHour: 6, icon: Sun },
  { id: 'preset-afternoon', label: 'Tarde', detail: '14:00', startHour: 14, icon: Sunset },
  { id: 'preset-night', label: 'Noche', detail: '22:00', startHour: 22, icon: Moon },
];

export default function ShiftPresets({
  skipRestDays,
  onToggleSkipRestDays,
  onApplyPreset,
  onClearAll,
}) {
  return (
    <section
      aria-labelledby="presets-heading"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 id="presets-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            2. Turno rápido
          </h2>
          <p className="text-sm text-slate-500">
            Aplica un horario a toda la quincena y luego ajusta días puntuales si lo necesitas.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((preset) => {
          const Icon = preset.icon;
          return (
            <button
              key={preset.id}
              id={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset.startHour)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-900 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <Icon className="w-4 h-4 text-sky-700" aria-hidden="true" />
              <span>{preset.label}</span>
              <span className="text-xs text-slate-400 tabular-nums">{preset.detail}</span>
            </button>
          );
        })}

        <button
          id="preset-clear"
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Poner en 0 h</span>
        </button>
      </div>

      <label className="mt-4 inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
        <input
          id="skipRestDays"
          type="checkbox"
          checked={skipRestDays}
          onChange={(e) => onToggleSkipRestDays(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
        />
        <span>Descansar domingos y festivos al aplicar turno rápido</span>
      </label>
    </section>
  );
}
