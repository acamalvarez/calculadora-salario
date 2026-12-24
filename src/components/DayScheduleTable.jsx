import { memo, useMemo, useState } from 'react';
import { ChevronRight, ChevronsUpDown, Copy } from 'lucide-react';
import {
  HALF_HOUR_OPTIONS,
  LUNCH_OPTIONS,
  PERIOD_META,
  convertInputDate,
  formatCOP,
  formatHalfHour,
  formatHours,
  getIsoWeekKey,
  getNetWorkedHours,
  crossesMidnight,
  normalizePeriodType,
} from '../lib/payroll.js';

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

const SHORT_RANGE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
});

const SURCHARGE_PILLS = [
  { key: 'recargo_nocturno', short: 'RN', title: 'Recargo nocturno', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200/80' },
  { key: 'extra_diurna', short: 'HED', title: 'Hora extra diurna', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200/80' },
  { key: 'extra_nocturna', short: 'HEN', title: 'Hora extra nocturna', cls: 'bg-purple-50 text-purple-800 border-purple-200/80' },
  { key: 'dominical_diurna', short: 'DD', title: 'Dominical / festivo diurno', cls: 'bg-amber-50 text-amber-900 border-amber-200/80' },
  { key: 'dominical_nocturna', short: 'DN', title: 'Dominical / festivo nocturno', cls: 'bg-orange-50 text-orange-900 border-orange-200/80' },
  { key: 'extra_dominical_diurna', short: 'HEDD', title: 'Extra dominical diurna', cls: 'bg-rose-50 text-rose-800 border-rose-200/80' },
  { key: 'extra_dominical_nocturna', short: 'HEDN', title: 'Extra dominical nocturna', cls: 'bg-rose-100 text-rose-900 border-rose-300/80' },
];

function formatShortDay(dateStr) {
  const dateObj = convertInputDate(dateStr);
  const formatted = WEEKDAY_FORMATTER.format(dateObj);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function formatWeekRange(firstDateStr, lastDateStr) {
  const firstFmt = SHORT_RANGE_FORMATTER.format(convertInputDate(firstDateStr));
  if (firstDateStr === lastDateStr) return firstFmt;
  const lastFmt = SHORT_RANGE_FORMATTER.format(convertInputDate(lastDateStr));
  return `${firstFmt} – ${lastFmt}`;
}

function formatEndOptionLabel(endHour, startHour) {
  const base = formatHalfHour(endHour);
  if (endHour === startHour) return `${base} (0 h)`;
  if (crossesMidnight(startHour, endHour)) return `${base} (+1d)`;
  return base;
}

const DayRow = memo(function DayRow({
  day,
  index,
  breakdown,
  onUpdateDay,
  onCopyDayToWorked,
}) {
  const dayLabel = formatShortDay(day.date);
  const netHours = getNetWorkedHours(day);
  const isWorked = day.worked !== false;
  const activePills = breakdown
    ? SURCHARGE_PILLS.filter((pill) => (breakdown.hoursByType[pill.key] || 0) > 0)
    : [];
  const rowBg = day.isRestDay
    ? 'bg-amber-50/50'
    : !isWorked
      ? 'bg-slate-50/60'
      : 'bg-white';

  return (
    <div className={`py-3 px-3 rounded-lg transition-colors ${rowBg}`}>
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(130px,1fr)_82px_124px_76px_74px] gap-2.5 sm:gap-2 items-center">
        <div className="flex items-start justify-between sm:justify-start gap-2 min-w-0">
          <label
            htmlFor={`worked-${index}`}
            className="flex items-start gap-2.5 cursor-pointer select-none min-w-0"
          >
            <input
              id={`worked-${index}`}
              type="checkbox"
              checked={isWorked}
              onChange={(e) => onUpdateDay(index, 'worked', e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            />
            <span className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span
                className={`text-sm font-semibold tabular-nums ${
                  isWorked ? 'text-slate-800' : 'text-slate-400'
                }`}
              >
                {dayLabel}
              </span>
              {day.holidayName && (
                <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                  Festivo · {day.holidayName}
                </span>
              )}
              {!day.holidayName && day.isSunday && (
                <span className="inline-flex items-center rounded-md bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-900">
                  Domingo
                </span>
              )}
            </span>
          </label>

          <div className="sm:hidden shrink-0 flex items-center gap-1.5">
            {isWorked && onCopyDayToWorked && (
              <button
                type="button"
                aria-label={`Aplicar horario de ${dayLabel} a todos los días trabajados`}
                title="Aplicar este horario a todos los días trabajados"
                onClick={() => onCopyDayToWorked(index)}
                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:text-sky-700 hover:border-sky-300 p-1 transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                isWorked && netHours > 0
                  ? 'bg-sky-50 text-sky-800 border border-sky-200/70'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {isWorked ? `${formatHours(netHours)} h` : 'Descanso'}
            </span>
          </div>
        </div>

        <div
          className={
            isWorked ? 'grid grid-cols-3 sm:contents gap-2' : 'hidden sm:contents'
          }
        >
          <div>
            <label
              htmlFor={`startHour-${index}`}
              className="block sm:sr-only text-xs font-medium text-slate-500 mb-1"
            >
              Inicio<span className="sr-only"> ({dayLabel})</span>
            </label>
            <select
              id={`startHour-${index}`}
              value={day.startHour}
              disabled={!isWorked}
              onChange={(e) => onUpdateDay(index, 'startHour', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs sm:text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed"
            >
              {HALF_HOUR_OPTIONS.map((hour) => (
                <option key={hour} value={hour}>
                  {formatHalfHour(hour)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`endHour-${index}`}
              className="block sm:sr-only text-xs font-medium text-slate-500 mb-1"
            >
              Fin<span className="sr-only"> ({dayLabel})</span>
            </label>
            <select
              id={`endHour-${index}`}
              value={day.endHour}
              disabled={!isWorked}
              onChange={(e) => onUpdateDay(index, 'endHour', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs sm:text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed"
            >
              {HALF_HOUR_OPTIONS.map((hour) => (
                <option key={hour} value={hour}>
                  {formatEndOptionLabel(hour, day.startHour)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`lunchHours-${index}`}
              className="block sm:sr-only text-xs font-medium text-slate-500 mb-1"
            >
              Almuerzo<span className="sr-only"> ({dayLabel})</span>
            </label>
            <select
              id={`lunchHours-${index}`}
              value={day.lunchHours}
              disabled={!isWorked}
              onChange={(e) => onUpdateDay(index, 'lunchHours', Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs sm:text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed"
            >
              {LUNCH_OPTIONS.map((hours) => (
                <option key={hours} value={hours}>
                  {formatHours(hours)} h
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-end gap-1">
          {isWorked && onCopyDayToWorked && (
            <button
              type="button"
              aria-label={`Aplicar horario de ${dayLabel} a todos los días trabajados`}
              title="Aplicar este horario a todos los días trabajados"
              onClick={() => onCopyDayToWorked(index)}
              className="inline-flex items-center justify-center rounded-md text-slate-400 hover:text-sky-700 hover:bg-sky-50 p-1 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <span
            data-testid={`netHours-${index}`}
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums whitespace-nowrap ${
              isWorked && netHours > 0
                ? 'bg-sky-50 text-sky-800 border border-sky-200/70'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            {isWorked ? `${formatHours(netHours)} h` : 'Libre'}
          </span>
        </div>
      </div>

      {isWorked && activePills.length > 0 && (
        <div className="mt-2 pl-6 flex flex-wrap items-center gap-1.5">
          {activePills.map((pill) => (
            <span
              key={pill.key}
              title={pill.title}
              className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${pill.cls}`}
            >
              {formatHours(breakdown.hoursByType[pill.key])}h {pill.short}
            </span>
          ))}
          {breakdown.extraPay > 0 && (
            <span className="text-[11px] font-semibold text-emerald-700 tabular-nums ml-0.5">
              +{formatCOP(breakdown.extraPay)}
            </span>
          )}
        </div>
      )}
    </div>
  );
});

export default function DayScheduleTable({
  periodType = 'quincenal',
  days,
  dayBreakdowns = {},
  onUpdateDay,
  onCopyDayToWorked,
  compensatorio,
  compensatorioMode,
  onCompensatorioChange,
  onCompensatorioModeChange,
  totalHorasDominicales,
  compensatorioError,
  novedades,
  onUpdateNovedad,
  novedadesError,
  diasPeriodo,
  diasQuincena = 15,
  overtimeDailyExceeded = [],
  overtimeWeeklyExceeded = [],
}) {
  const safePeriodType = normalizePeriodType(periodType);
  const periodMeta = PERIOD_META[safePeriodType];
  const maxCommercialDays = diasPeriodo ?? diasQuincena;
  const useWeeklyGroups = days.length > 16;

  const hasOvertimeCapWarning =
    overtimeDailyExceeded.length > 0 || overtimeWeeklyExceeded.length > 0;
  const activeNovedadesDays =
    (Number(novedades?.ausenciaNoRemunerada) || 0) +
    (Number(novedades?.incapacidadEps) || 0) +
    (Number(novedades?.incapacidadArl) || 0) +
    (Number(novedades?.vacaciones) || 0);

  const weekGroups = useMemo(() => {
    if (!useWeeklyGroups) return [];
    const dailyExceededDates = new Set(overtimeDailyExceeded.map((item) => item.date));
    const weeklyExceededKeys = new Set(overtimeWeeklyExceeded.map((item) => item.weekStart));
    const map = new Map();

    days.forEach((day, index) => {
      const weekKey = getIsoWeekKey(convertInputDate(day.date));
      if (!map.has(weekKey)) {
        map.set(weekKey, []);
      }
      map.get(weekKey).push({ day, index });
    });

    return Array.from(map.entries()).map(([weekKey, items], idx) => {
      let workedCount = 0;
      let totalNetHours = 0;
      let totalExtraPay = 0;
      let holidayCount = 0;
      let hasDailyWarning = false;

      for (const { day } of items) {
        const net = getNetWorkedHours(day);
        if (day.worked !== false && net > 0) {
          workedCount += 1;
          totalNetHours += net;
        }
        if (day.holidayName) {
          holidayCount += 1;
        }
        if (dailyExceededDates.has(day.date)) {
          hasDailyWarning = true;
        }
        totalExtraPay += dayBreakdowns[day.date]?.extraPay || 0;
      }

      const firstDate = items[0].day.date;
      const lastDate = items[items.length - 1].day.date;

      return {
        weekKey,
        weekNumber: idx + 1,
        rangeLabel: formatWeekRange(firstDate, lastDate),
        items,
        workedCount,
        totalNetHours,
        totalExtraPay,
        holidayCount,
        hasWarning: weeklyExceededKeys.has(weekKey) || hasDailyWarning,
      };
    });
  }, [useWeeklyGroups, days, dayBreakdowns, overtimeDailyExceeded, overtimeWeeklyExceeded]);

  const periodScopeKey = `${safePeriodType}:${days[0]?.date ?? ''}:${days.length}`;
  const [trackedScopeKey, setTrackedScopeKey] = useState(periodScopeKey);
  const [openWeeks, setOpenWeeks] = useState(() => {
    if (weekGroups.length === 0) return new Set();
    const initial = new Set([weekGroups[0].weekKey]);
    for (const group of weekGroups) {
      if (group.hasWarning) initial.add(group.weekKey);
    }
    return initial;
  });

  if (trackedScopeKey !== periodScopeKey) {
    setTrackedScopeKey(periodScopeKey);
    if (weekGroups.length === 0) {
      setOpenWeeks(new Set());
    } else {
      const nextOpen = new Set([weekGroups[0].weekKey]);
      for (const group of weekGroups) {
        if (group.hasWarning) nextOpen.add(group.weekKey);
      }
      setOpenWeeks(nextOpen);
    }
  }

  const allWeeksOpen =
    weekGroups.length > 0 && weekGroups.every((group) => openWeeks.has(group.weekKey));

  function handleToggleAllWeeks() {
    if (allWeeksOpen) {
      setOpenWeeks(new Set());
    } else {
      setOpenWeeks(new Set(weekGroups.map((group) => group.weekKey)));
    }
  }

  function handleWeekToggle(weekKey, isOpen) {
    setOpenWeeks((prev) => {
      if (prev.has(weekKey) === isOpen) return prev;
      const next = new Set(prev);
      if (isOpen) {
        next.add(weekKey);
      } else {
        next.delete(weekKey);
      }
      return next;
    });
  }

  return (
    <section
      aria-labelledby="schedule-heading"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <h2 id="schedule-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            3. Horario día por día
          </h2>
          <p className="text-sm text-slate-500">
            Marca los días trabajados y ajusta inicio, fin y almuerzo (pausa no remunerada, CST Art. 167).
          </p>
        </div>

        {useWeeklyGroups && weekGroups.length > 1 && (
          <button
            type="button"
            id="btn-toggle-all-weeks"
            aria-expanded={allWeeksOpen}
            onClick={handleToggleAllWeeks}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>{allWeeksOpen ? 'Contraer semanas' : 'Expandir semanas'}</span>
          </button>
        )}
      </div>

      {!useWeeklyGroups ? (
        <>
          <div className="hidden sm:grid sm:grid-cols-[minmax(130px,1fr)_82px_124px_76px_74px] gap-2 px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
            <div>Día</div>
            <div>Inicio</div>
            <div>Fin</div>
            <div>Almuerzo</div>
            <div className="text-right">Neto</div>
          </div>

          <div className="divide-y divide-slate-100">
            {days.map((day, index) => (
              <DayRow
                key={day.date}
                day={day}
                index={index}
                breakdown={dayBreakdowns[day.date]}
                onUpdateDay={onUpdateDay}
                onCopyDayToWorked={onCopyDayToWorked}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="space-y-2.5">
          {weekGroups.map((week) => {
            const isOpen = openWeeks.has(week.weekKey);
            return (
              <details
                key={week.weekKey}
                open={isOpen}
                onToggle={(e) => handleWeekToggle(week.weekKey, e.currentTarget.open)}
                className="disclosure-card rounded-xl border border-slate-200/80 bg-white overflow-hidden"
              >
                <summary className="list-none flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer select-none bg-slate-50/70 hover:bg-slate-100/70 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-[-2px]">
                  <span className="flex items-center gap-2 min-w-0">
                    <ChevronRight
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-90' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      Semana {week.weekNumber}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {week.rangeLabel}
                    </span>
                  </span>

                  <span className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
                    {week.holidayCount > 0 && (
                      <span className="inline-flex items-center rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                        {week.holidayCount === 1 ? '1 festivo' : `${week.holidayCount} festivos`}
                      </span>
                    )}
                    {week.hasWarning && (
                      <span className="inline-flex items-center rounded-md bg-amber-100 border border-amber-300/80 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">
                        Tope extra
                      </span>
                    )}
                    {week.totalExtraPay > 0 && (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        +{formatCOP(week.totalExtraPay)}
                      </span>
                    )}
                    <span className="inline-flex items-center rounded-full bg-white border border-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-700">
                      {week.workedCount} d · {formatHours(week.totalNetHours)} h
                    </span>
                  </span>
                </summary>

                <div className="p-2 border-t border-slate-100">
                  <div className="hidden sm:grid sm:grid-cols-[minmax(130px,1fr)_82px_124px_76px_74px] gap-2 px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <div>Día</div>
                    <div>Inicio</div>
                    <div>Fin</div>
                    <div>Almuerzo</div>
                    <div className="text-right">Neto</div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {week.items.map(({ day, index }) => (
                      <DayRow
                        key={day.date}
                        day={day}
                        index={index}
                        breakdown={dayBreakdowns[day.date]}
                        onUpdateDay={onUpdateDay}
                        onCopyDayToWorked={onCopyDayToWorked}
                      />
                    ))}
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      )}

      {hasOvertimeCapWarning && (
        <p
          role="status"
          className="mt-4 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
        >
          Aviso legal (Ley 50 de 1990, Art. 22): El tope máximo de horas extras es de 2 h/día y 12 h/semana.{' '}
          {overtimeDailyExceeded.length > 0 && (
            <span>
              Días con más de 2 h extras: {overtimeDailyExceeded.length}.{' '}
            </span>
          )}
          {overtimeWeeklyExceeded.length > 0 && (
            <span>
              Semanas con más de 12 h extras: {overtimeWeeklyExceeded.length}.
            </span>
          )}
        </p>
      )}

      {novedades && onUpdateNovedad && (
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
              <div>
                <label htmlFor="nov-ausencia" className="block text-xs font-medium text-slate-700 mb-1">
                  Ausencia no rem. (días)
                </label>
                <input
                  id="nov-ausencia"
                  type="number"
                  min="0"
                  max={maxCommercialDays}
                  step="1"
                  value={novedades.ausenciaNoRemunerada}
                  onChange={(e) => onUpdateNovedad('ausenciaNoRemunerada', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="nov-eps" className="block text-xs font-medium text-slate-700 mb-1">
                  Incap. EPS 66,7% (días)
                </label>
                <input
                  id="nov-eps"
                  type="number"
                  min="0"
                  max={maxCommercialDays}
                  step="1"
                  value={novedades.incapacidadEps}
                  onChange={(e) => onUpdateNovedad('incapacidadEps', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="nov-arl" className="block text-xs font-medium text-slate-700 mb-1">
                  Incap. ARL 100% (días)
                </label>
                <input
                  id="nov-arl"
                  type="number"
                  min="0"
                  max={maxCommercialDays}
                  step="1"
                  value={novedades.incapacidadArl}
                  onChange={(e) => onUpdateNovedad('incapacidadArl', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="nov-vacaciones" className="block text-xs font-medium text-slate-700 mb-1">
                  Vacaciones (días)
                </label>
                <input
                  id="nov-vacaciones"
                  type="number"
                  min="0"
                  max={maxCommercialDays}
                  step="1"
                  value={novedades.vacaciones}
                  onChange={(e) => onUpdateNovedad('vacaciones', e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
                />
              </div>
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
      )}

      <div className="mt-5 pt-5 border-t border-slate-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label
              htmlFor="compensatorioValue"
              className="block text-sm font-semibold text-slate-800"
            >
              Horas dominicales/festivas con día compensatorio
            </label>
            <p className="text-xs text-slate-500 mt-0.5">
              Registradas {periodMeta.inThisNoun}:{' '}
              <strong className="text-slate-700">{formatHours(totalHorasDominicales)} h</strong>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="compensatorioMode" className="sr-only">
              Tipo de descanso compensatorio
            </label>
            <select
              id="compensatorioMode"
              value={compensatorioMode}
              onChange={(e) => onCompensatorioModeChange(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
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
              className="w-24 sm:w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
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
    </section>
  );
}
