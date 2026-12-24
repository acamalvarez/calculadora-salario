import { Briefcase, Sun, Sunset, Moon, RefreshCw, RotateCcw } from 'lucide-react';
import {
  PERIOD_META,
  formatHalfHour,
  normalizeHalfHour,
  normalizePeriodType,
} from '../lib/payroll.js';

export default function ShiftPresets({
  periodType = 'quincenal',
  skipRestDays,
  skipSaturdays,
  flexibleSchedule,
  ordinaryHoursPerDay,
  weeklyMaxHours,
  activePreset,
  onToggleSkipRestDays,
  onToggleSkipSaturdays,
  onToggleFlexibleSchedule,
  onApplyPreset,
  onClearAll,
}) {
  const periodMeta = PERIOD_META[normalizePeriodType(periodType)];
  const presets = [
    {
      id: 'preset-office',
      key: 'office',
      label: 'Oficina (L–V)',
      detail: '08:00–17:00 · 1 h alm.',
      startHour: 8,
      endHour: 17,
      lunchHours: 1,
      forceSkipSaturdays: true,
      icon: Briefcase,
    },
    {
      id: 'preset-morning',
      key: 'morning',
      label: 'Mañana',
      detail: `${formatHalfHour(6)}–${formatHalfHour(normalizeHalfHour(6 + ordinaryHoursPerDay))}`,
      startHour: 6,
      endHour: null,
      lunchHours: 0,
      forceSkipSaturdays: false,
      icon: Sun,
    },
    {
      id: 'preset-afternoon',
      key: 'afternoon',
      label: 'Tarde',
      detail: `${formatHalfHour(14)}–${formatHalfHour(normalizeHalfHour(14 + ordinaryHoursPerDay))}`,
      startHour: 14,
      endHour: null,
      lunchHours: 0,
      forceSkipSaturdays: false,
      icon: Sunset,
    },
    {
      id: 'preset-night',
      key: 'night',
      label: 'Noche',
      detail: `${formatHalfHour(22)}–${formatHalfHour(normalizeHalfHour(22 + ordinaryHoursPerDay))}`,
      startHour: 22,
      endHour: null,
      lunchHours: 0,
      forceSkipSaturdays: false,
      icon: Moon,
    },
    {
      id: 'preset-rotational-2x2x2',
      key: 'rotational_2x2x2',
      label: 'Rotativo 2×2×2',
      detail: '2d · 2n · 2 lib. (12 h)',
      startHour: 6,
      endHour: 18,
      lunchHours: 0,
      isRotational: true,
      forceSkipSaturdays: false,
      icon: RefreshCw,
    },
  ];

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
            Aplica un horario a {periodMeta.allNoun} y luego ajusta días puntuales en bloques de 30 min.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => {
          const Icon = preset.icon;
          const isActive = activePreset === preset.key;
          return (
            <button
              key={preset.id}
              id={preset.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onApplyPreset(preset)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2 ${
                isActive
                  ? 'border-sky-300 bg-sky-50 text-sky-950'
                  : 'border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-900 text-slate-700'
              }`}
            >
              <Icon className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
              <span>{preset.label}</span>
              <span className="text-xs text-slate-500 tabular-nums">{preset.detail}</span>
            </button>
          );
        })}

        <button
          id="preset-clear"
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Poner en 0 h</span>
        </button>
      </div>

      <fieldset className="mt-4 flex flex-col gap-2.5 border-0 p-0 m-0">
        <legend className="sr-only">Opciones de días de descanso</legend>

        <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
          <input
            id="skipRestDays"
            type="checkbox"
            checked={skipRestDays}
            onChange={(e) => onToggleSkipRestDays(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          />
          <span>Descansar domingos y festivos</span>
        </label>

        <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
          <input
            id="skipSaturdays"
            type="checkbox"
            checked={skipSaturdays}
            onChange={(e) => onToggleSkipSaturdays(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          />
          <span>
            Descansar sábados{' '}
            <span className="text-xs text-slate-500">(jornada L–V · sábados laborados cuentan como extra)</span>
          </span>
        </label>

        {skipSaturdays && (
          <label className="ml-6 inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
            <input
              id="flexibleSchedule"
              type="checkbox"
              checked={flexibleSchedule}
              onChange={(e) => onToggleFlexibleSchedule(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            />
            <span>
              Jornada flexible L–V{' '}
              <span className="text-xs text-slate-500">
                (hasta 9 h/día sin extra dentro de {weeklyMaxHours} h/sem, CST Art. 161)
              </span>
            </span>
          </label>
        )}
      </fieldset>
    </section>
  );
}
