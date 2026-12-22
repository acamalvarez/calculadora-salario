import { convertInputDate } from '../lib/payroll.js';

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

function formatShortDay(dateStr) {
  const dateObj = convertInputDate(dateStr);
  const formatted = WEEKDAY_FORMATTER.format(dateObj);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export default function DayScheduleTable({
  days,
  onUpdateDay,
  compensatorio,
  onCompensatorioChange,
  totalHorasDominicales,
  compensatorioError,
}) {
  return (
    <section
      aria-labelledby="schedule-heading"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
    >
      <div className="mb-4">
        <h2 id="schedule-heading" className="text-lg font-bold text-slate-900 tracking-tight">
          3. Horario día por día
        </h2>
        <p className="text-sm text-slate-500">
          Los domingos y festivos oficiales de Colombia se resaltan automáticamente.
        </p>
      </div>

      <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
        <div className="col-span-6">Día</div>
        <div className="col-span-3">Hora inicio (0–23)</div>
        <div className="col-span-3">Horas trabajadas</div>
      </div>

      <div className="divide-y divide-slate-100">
        {days.map((day, index) => {
          const rowBg = day.isRestDay ? 'bg-amber-50/50' : 'bg-white';
          return (
            <div
              key={day.date}
              className={`grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center py-3 px-3 rounded-lg ${rowBg}`}
            >
              <div className="sm:col-span-6 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-800 tabular-nums">
                  {formatShortDay(day.date)}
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
              </div>

              <div className="grid grid-cols-2 sm:contents gap-2.5">
                <div className="sm:col-span-3">
                  <label
                    htmlFor={`startHour-${index}`}
                    className="block sm:hidden text-xs font-medium text-slate-500 mb-1"
                  >
                    Hora inicio
                  </label>
                  <input
                    id={`startHour-${index}`}
                    type="number"
                    min="0"
                    max="23"
                    value={day.startHour}
                    onChange={(e) => onUpdateDay(index, 'startHour', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label
                    htmlFor={`numHours-${index}`}
                    className="block sm:hidden text-xs font-medium text-slate-500 mb-1"
                  >
                    Horas trabajadas
                  </label>
                  <input
                    id={`numHours-${index}`}
                    type="number"
                    min="0"
                    max="16"
                    step="1"
                    value={day.numHours}
                    onChange={(e) => onUpdateDay(index, 'numHours', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-5 border-t border-slate-200/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label
              htmlFor="compensatorioValue"
              className="block text-sm font-semibold text-slate-800"
            >
              Horas dominicales/festivas con día compensatorio
            </label>
            <p className="text-xs text-slate-500 mt-0.5">
              Registradas en esta quincena: <strong className="text-slate-700">{totalHorasDominicales} h</strong>.
            </p>
          </div>
          <input
            id="compensatorioValue"
            type="number"
            min="0"
            max={totalHorasDominicales}
            value={compensatorio}
            onChange={(e) => onCompensatorioChange(e.target.value)}
            className="w-full sm:w-28 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
          />
        </div>
        {compensatorioError && (
          <p
            id="compensatorio-error"
            role="alert"
            className="mt-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
          >
            {compensatorioError}
          </p>
        )}
      </div>
    </section>
  );
}
