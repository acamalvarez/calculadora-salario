import { useMemo, useState } from 'react';
import { ChevronRight, ChevronsUpDown, Info } from 'lucide-react';
import {
  convertInputDate,
  formatCOP,
  formatHours,
  getIsoWeekKey,
  getNetWorkedHours,
  normalizeContractType,
  normalizePeriodType,
} from '../lib/payroll.js';
import DayRow from './DayRow.jsx';
import SurchargeLegend from './guide/SurchargeLegend.jsx';

const SHORT_RANGE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
});

function formatWeekRange(firstDateStr, lastDateStr) {
  const firstFmt = SHORT_RANGE_FORMATTER.format(convertInputDate(firstDateStr));
  if (firstDateStr === lastDateStr) return firstFmt;
  const lastFmt = SHORT_RANGE_FORMATTER.format(convertInputDate(lastDateStr));
  return `${firstFmt} – ${lastFmt}`;
}

function buildInitialOpenWeeks(weekGroups) {
  if (weekGroups.length === 0) return new Set();
  const initial = new Set([weekGroups[0].weekKey]);
  for (const group of weekGroups) {
    if (group.hasWarning) initial.add(group.weekKey);
  }
  return initial;
}

export default function DayScheduleTable({
  periodType = 'quincenal',
  contractType = 'tiempo_completo',
  skipSaturdays = false,
  novedades = null,
  days,
  dayBreakdowns = {},
  onUpdateDay,
  onCopyDayToWorked,
  onSwitchToPartTime,
  overtimeDailyExceeded = [],
  overtimeWeeklyExceeded = [],
  payroll = null,
  children,
}) {
  const safePeriodType = normalizePeriodType(periodType);
  const isPartTime = normalizeContractType(contractType) === 'por_dias';
  const useWeeklyGroups = days.length > 16;
  const hasOvertimeCapWarning =
    overtimeDailyExceeded.length > 0 || overtimeWeeklyExceeded.length > 0;

  const showPartTimeHint = useMemo(() => {
    if (isPartTime || !onSwitchToPartTime) return false;
    if ((novedades?.ausenciaNoRemunerada || 0) > 0) return false;
    const regularDays = days.filter(
      (d) => !d.isRestDay && !(skipSaturdays && d.isSaturday)
    );
    if (regularDays.length < 3) return false;
    const checkedRegularDays = regularDays.filter((d) => d.worked !== false).length;
    return checkedRegularDays < regularDays.length;
  }, [isPartTime, onSwitchToPartTime, novedades, days, skipSaturdays]);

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
  const [openWeeks, setOpenWeeks] = useState(() => buildInitialOpenWeeks(weekGroups));

  if (trackedScopeKey !== periodScopeKey) {
    setTrackedScopeKey(periodScopeKey);
    setOpenWeeks(buildInitialOpenWeeks(weekGroups));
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

      <details
        id="schedule-surcharge-legend"
        className="no-print disclosure-card mb-4 rounded-xl border border-slate-200/80 bg-slate-50/60 overflow-hidden group"
      >
        <summary className="list-none flex items-center gap-1.5 px-3 py-2 cursor-pointer select-none text-xs font-semibold text-slate-700 hover:text-sky-800 hover:bg-slate-100/70 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-[-2px]">
          <ChevronRight
            className="w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 group-open:rotate-90"
            aria-hidden="true"
          />
          <span>Ver significado de siglas (RN, HED, HEN, DD, DN…)</span>
        </summary>
        <div className="px-3 pb-3 pt-2 border-t border-slate-200/60 bg-white">
          <SurchargeLegend payroll={payroll} compact />
        </div>
      </details>

      {showPartTimeHint && (
        <div
          role="status"
          className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900"
        >
          <span className="inline-flex items-start gap-2 min-w-0 flex-1">
            <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              En <strong>Tiempo completo</strong>, los días desmarcados siguen pagándose dentro del salario básico fijo. Si liquidas a alguien que trabaja solo algunos días (ej. servicio doméstico), cambia a <strong>Trabajo por días</strong>.
            </span>
          </span>
          <button
            type="button"
            id="btn-switch-to-part-time"
            onClick={onSwitchToPartTime}
            className="shrink-0 font-semibold text-sky-900 bg-white hover:bg-sky-100 border border-sky-300 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer"
          >
            Cambiar a Trabajo por días
          </button>
        </div>
      )}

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

      {children}
    </section>
  );
}
