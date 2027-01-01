import { Briefcase, Sun, Sunset, Moon, RefreshCw, RotateCcw, CalendarDays } from 'lucide-react';
import {
  PERIOD_META,
  PRESET_DEFAULTS,
  formatHalfHour,
  normalizeContractType,
  normalizeHalfHour,
  normalizePeriodType,
} from '../lib/payroll.js';

const PART_TIME_PRESETS = [
  { key: 1, id: 'preset-pt-1', label: '1 día/sem', detail: 'Mié · 08:00–17:00 (1 h alm.)' },
  { key: 2, id: 'preset-pt-2', label: '2 días/sem', detail: 'Mar y jue · 08:00–17:00' },
  { key: 3, id: 'preset-pt-3', label: '3 días/sem', detail: 'Lun, mié y vie · 08:00–17:00' },
];

export default function ShiftPresets({
  periodType = 'quincenal',
  contractType = 'tiempo_completo',
  partTimeDaysPerWeek = null,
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
  onApplyPartTimePreset,
  onClearAll,
}) {
  const periodMeta = PERIOD_META[normalizePeriodType(periodType)];
  const isPartTime = normalizeContractType(contractType) === 'por_dias';

  if (isPartTime) {
    return (
      <section
        aria-labelledby="presets-heading"
        className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 id="presets-heading" className="text-lg font-bold text-slate-900 tracking-tight">
              2. Frecuencia semanal rápida
            </h2>
            <p className="text-sm text-slate-500">
              Selecciona cuántos días por semana trabaja en {periodMeta.allNoun} y ajusta fechas puntuales abajo.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PART_TIME_PRESETS.map((preset) => {
            const isActive = partTimeDaysPerWeek === preset.key;
            return (
              <button
                key={preset.id}
                id={preset.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onApplyPartTimePreset?.(preset.key)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2 ${
                  isActive
                    ? 'border-sky-300 bg-sky-50 text-sky-950'
                    : 'border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-900 text-slate-700'
                }`}
              >
                <CalendarDays className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
                <span>{preset.label}</span>
                <span className="text-xs text-slate-500">{preset.detail}</span>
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
            <span>Poner en 0 d</span>
          </button>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          En trabajo por días, los sábados cuentan como día ordinario y solo se pagan los días marcados.
        </p>
      </section>
    );
  }

  const presets = [
    {
      ...PRESET_DEFAULTS.office,
      id: 'preset-office',
      key: 'office',
      label: 'Oficina (L–V)',
      detail: '08:00–17:00 · 1 h alm.',
      icon: Briefcase,
    },
    {
      ...PRESET_DEFAULTS.morning,
      id: 'preset-morning',
      key: 'morning',
      label: 'Mañana',
      detail: `${formatHalfHour(PRESET_DEFAULTS.morning.startHour)}–${formatHalfHour(normalizeHalfHour(PRESET_DEFAULTS.morning.startHour + ordinaryHoursPerDay))}`,
      icon: Sun,
    },
    {
      ...PRESET_DEFAULTS.afternoon,
      id: 'preset-afternoon',
      key: 'afternoon',
      label: 'Tarde',
      detail: `${formatHalfHour(PRESET_DEFAULTS.afternoon.startHour)}–${formatHalfHour(normalizeHalfHour(PRESET_DEFAULTS.afternoon.startHour + ordinaryHoursPerDay))}`,
      icon: Sunset,
    },
    {
      ...PRESET_DEFAULTS.night,
      id: 'preset-night',
      key: 'night',
      label: 'Noche',
      detail: `${formatHalfHour(PRESET_DEFAULTS.night.startHour)}–${formatHalfHour(normalizeHalfHour(PRESET_DEFAULTS.night.startHour + ordinaryHoursPerDay))}`,
      icon: Moon,
    },
    {
      ...PRESET_DEFAULTS.rotational_2x2x2,
      id: 'preset-rotational-2x2x2',
      key: 'rotational_2x2x2',
      label: 'Rotativo 2×2×2',
      detail: '2d · 2n · 2 lib. (12 h)',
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
