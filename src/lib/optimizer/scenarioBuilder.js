import { convertInputDate, normalizeRestDayOfWeek } from '../payroll/calendar.js';
import { calculatePayroll } from '../payroll/calculator.js';
import {
  applyRotational2x2x2,
  buildInitialDays,
  getNetWorkedHours,
  normalizeHalfHour,
  roundToHalf,
} from '../payroll/shifts.js';
import { createScenarioFromPattern } from './patterns.js';

export function normalizeYearMonth(yearMonth, fallbackDate = new Date()) {
  if (typeof yearMonth === 'string' && /^\d{4}-\d{2}$/.test(yearMonth)) {
    const year = Number(yearMonth.slice(0, 4));
    const month = Number(yearMonth.slice(5, 7));
    if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) {
      return yearMonth;
    }
  }
  const d =
    typeof fallbackDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDate)
      ? convertInputDate(fallbackDate)
      : fallbackDate instanceof Date && !Number.isNaN(fallbackDate.getTime())
        ? fallbackDate
        : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function resolveScenario(scenario) {
  return typeof scenario === 'string'
    ? createScenarioFromPattern(scenario)
    : scenario || createScenarioFromPattern('l_s_6x7');
}

function computeScenarioCompensatorio(
  days,
  periodType,
  { workWeekDays, flexibleSchedule, mandatoryRestDayOfWeek, skipSaturdays },
  compensatorioMode = 'habitual'
) {
  const safeMode = compensatorioMode === 'ocasional' ? 'ocasional' : 'habitual';
  const nonHolidayWeekdayOffs = days.filter(
    (d) => !d.worked && !d.isRestDay && !(skipSaturdays && d.isSaturday)
  ).length;
  if (nonHolidayWeekdayOffs <= 0) {
    return { compensatorio: 0, compensatorioMode: safeMode };
  }

  const workedMandatoryRestDays = days.filter(
    (d) => d.worked && d.isMandatoryRestDay && getNetWorkedHours(d) > 0
  );
  if (workedMandatoryRestDays.length <= 0) {
    return { compensatorio: 0, compensatorioMode: safeMode };
  }

  const preview = calculatePayroll({
    salaryMonth: 1_000_000,
    auxilioTransporteMonth: 0,
    days,
    periodType,
    workWeekDays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
  });

  if (preview.totalHorasDominicales <= 0) {
    return { compensatorio: 0, compensatorioMode: safeMode };
  }

  const compensatedShifts = Math.min(workedMandatoryRestDays.length, nonHolidayWeekdayOffs);
  let rawCompHours = 0;
  for (let i = 0; i < compensatedShifts; i++) {
    const dateKey = workedMandatoryRestDays[i].date;
    const bd = preview.dayBreakdowns[dateKey]?.hoursByType;
    if (bd) {
      rawCompHours += (bd.dominical_diurna || 0) + (bd.dominical_nocturna || 0);
    }
  }

  const compensatorio = roundToHalf(Math.min(rawCompHours, preview.totalHorasDominicales));
  return {
    compensatorio,
    compensatorioMode: safeMode,
  };
}

function buildDaysFromScenarioConfig(startDateStr, periodType, resolvedScenario) {
  const mandatoryRestDayOfWeek = normalizeRestDayOfWeek(
    resolvedScenario.mandatoryRestDayOfWeek ?? 0
  );
  const skipSaturdays = Boolean(resolvedScenario.skipSaturdays);
  const skipRestDays = Boolean(resolvedScenario.skipRestDays);
  const skipHolidays = resolvedScenario.skipHolidays !== false;
  const flexibleSchedule = skipSaturdays && Boolean(resolvedScenario.flexibleSchedule);
  const offDayOfWeek =
    resolvedScenario.offDayOfWeek !== null && resolvedScenario.offDayOfWeek !== undefined
      ? normalizeRestDayOfWeek(resolvedScenario.offDayOfWeek)
      : null;

  if (resolvedScenario.isRotational) {
    const base = buildInitialDays(startDateStr, {
      periodType,
      skipSundaysAndHolidays: false,
      skipSaturdays: false,
      mandatoryRestDayOfWeek,
      startHour: 6,
      endHour: 18,
      lunchHours: 0,
    });
    return {
      days: applyRotational2x2x2(base),
      workWeekDays: 6,
      skipRestDays: false,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek,
      isRotational: true,
    };
  }

  const startHour = normalizeHalfHour(resolvedScenario.startHour, 7);
  const endHour = normalizeHalfHour(resolvedScenario.endHour, 14);
  const lunchHours = Math.max(0, roundToHalf(Number(resolvedScenario.lunchHours) || 0));

  const baseDays = buildInitialDays(startDateStr, {
    periodType,
    skipSundaysAndHolidays: skipRestDays,
    skipSaturdays,
    mandatoryRestDayOfWeek,
    startHour,
    endHour,
    lunchHours,
  });

  const days = baseDays.map((day) => {
    let nextDay = day;

    if (
      resolvedScenario.fridayEndHour !== null &&
      resolvedScenario.fridayEndHour !== undefined &&
      day.dayOfWeek === 5
    ) {
      nextDay = {
        ...nextDay,
        endHour: normalizeHalfHour(resolvedScenario.fridayEndHour, endHour),
      };
    }

    if (offDayOfWeek !== null && day.dayOfWeek === offDayOfWeek) {
      nextDay = { ...nextDay, worked: false };
    }

    if (skipHolidays && day.holidayName) {
      nextDay = { ...nextDay, worked: false };
    }

    return {
      ...nextDay,
      numHours: getNetWorkedHours(nextDay),
    };
  });

  return {
    days,
    workWeekDays: skipSaturdays ? 5 : 6,
    skipRestDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    isRotational: false,
  };
}

function projectCurrentDaysToMonth(startDateStr, currentContext) {
  const sourceDays = Array.isArray(currentContext?.days) ? currentContext.days : [];
  const skipSaturdays = Boolean(currentContext?.skipSaturdays);
  const skipRestDays = currentContext?.skipRestDays !== false;
  const flexibleSchedule = skipSaturdays && Boolean(currentContext?.flexibleSchedule);
  const mandatoryRestDayOfWeek = normalizeRestDayOfWeek(currentContext?.mandatoryRestDayOfWeek ?? 0);

  if (
    currentContext?.periodType === 'mensual' &&
    currentContext?.startDate === startDateStr &&
    sourceDays.length >= 28
  ) {
    return {
      days: sourceDays.map((day) => ({ ...day })),
      workWeekDays: skipSaturdays ? 5 : 6,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
      projectedFromPeriod: false,
    };
  }

  const baseDays = buildInitialDays(startDateStr, {
    periodType: 'mensual',
    skipSundaysAndHolidays: skipRestDays,
    skipSaturdays,
    mandatoryRestDayOfWeek,
    startHour: 6,
    lunchHours: 0,
  });

  if (sourceDays.length === 0) {
    return {
      days: baseDays,
      workWeekDays: skipSaturdays ? 5 : 6,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
      projectedFromPeriod: true,
    };
  }

  // Prefer non-holiday samples per weekday so a single holiday in a short period
  // does not turn every Monday of the target month into a day off.
  const weekdayTemplates = new Map();
  let holidaySample = null;
  for (const day of sourceDays) {
    if (day.holidayName && holidaySample === null) {
      holidaySample = day;
      continue;
    }
    if (!weekdayTemplates.has(day.dayOfWeek)) {
      weekdayTemplates.set(day.dayOfWeek, day);
    }
  }
  for (const day of sourceDays) {
    if (!weekdayTemplates.has(day.dayOfWeek)) {
      weekdayTemplates.set(day.dayOfWeek, day);
    }
  }

  const projectedDays = baseDays.map((day) => {
    if (day.holidayName) {
      const ref = holidaySample;
      if (ref) {
        const updated = {
          ...day,
          worked: Boolean(ref.worked),
          startHour: normalizeHalfHour(ref.startHour, day.startHour),
          endHour: normalizeHalfHour(ref.endHour, day.endHour),
          lunchHours: Math.max(0, roundToHalf(Number(ref.lunchHours) || 0)),
        };
        return { ...updated, numHours: getNetWorkedHours(updated) };
      }
      const updated = { ...day, worked: !skipRestDays };
      return { ...updated, numHours: getNetWorkedHours(updated) };
    }

    const template = weekdayTemplates.get(day.dayOfWeek);
    if (!template) return day;

    const updated = {
      ...day,
      worked: Boolean(template.worked),
      startHour: normalizeHalfHour(template.startHour, day.startHour),
      endHour: normalizeHalfHour(template.endHour, day.endHour),
      lunchHours: Math.max(0, roundToHalf(Number(template.lunchHours) || 0)),
    };
    return { ...updated, numHours: getNetWorkedHours(updated) };
  });

  return {
    days: projectedDays,
    workWeekDays: skipSaturdays ? 5 : 6,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    projectedFromPeriod: true,
  };
}

export function buildScenarioDays(yearMonth, scenario, currentContext = null) {
  const safeYearMonth = normalizeYearMonth(yearMonth);
  const startDateStr = `${safeYearMonth}-01`;
  const resolvedScenario = resolveScenario(scenario);

  if (resolvedScenario.patternId === 'current') {
    const current = projectCurrentDaysToMonth(startDateStr, currentContext);
    const rawCurrentComp = Math.max(0, parseFloat(currentContext?.compensatorio) || 0);
    const currentCompMode =
      currentContext?.compensatorioMode === 'ocasional' ? 'ocasional' : 'habitual';

    if (rawCurrentComp <= 0) {
      return { ...current, compensatorio: 0, compensatorioMode: currentCompMode };
    }

    if (!current.projectedFromPeriod) {
      const preview = calculatePayroll({
        salaryMonth: 1_000_000,
        auxilioTransporteMonth: 0,
        days: current.days,
        periodType: 'mensual',
        workWeekDays: current.workWeekDays,
        flexibleSchedule: current.flexibleSchedule,
        mandatoryRestDayOfWeek: current.mandatoryRestDayOfWeek,
      });
      return {
        ...current,
        compensatorio: Math.min(rawCurrentComp, preview.totalHorasDominicales),
        compensatorioMode: currentCompMode,
      };
    }

    const projectedComp = computeScenarioCompensatorio(
      current.days,
      'mensual',
      {
        ...current,
        skipSaturdays: Boolean(currentContext?.skipSaturdays),
      },
      currentCompMode
    );
    return {
      ...current,
      compensatorio: projectedComp.compensatorio,
      compensatorioMode: projectedComp.compensatorioMode,
    };
  }

  const built = buildDaysFromScenarioConfig(startDateStr, 'mensual', resolvedScenario);
  const comp = computeScenarioCompensatorio(built.days, 'mensual', built);
  return {
    days: built.days,
    workWeekDays: built.workWeekDays,
    flexibleSchedule: built.flexibleSchedule,
    mandatoryRestDayOfWeek: built.mandatoryRestDayOfWeek,
    projectedFromPeriod: false,
    compensatorio: comp.compensatorio,
    compensatorioMode: comp.compensatorioMode,
  };
}

export function applyScenarioToPeriodDays(startDateStr, periodType, scenario) {
  const built = buildDaysFromScenarioConfig(startDateStr, periodType, resolveScenario(scenario));
  const comp = computeScenarioCompensatorio(built.days, periodType, built);
  return {
    days: built.days,
    activePreset: built.isRotational ? 'rotational_2x2x2' : null,
    skipRestDays: built.skipRestDays,
    skipSaturdays: built.skipSaturdays,
    flexibleSchedule: built.flexibleSchedule,
    mandatoryRestDayOfWeek: built.mandatoryRestDayOfWeek,
    compensatorio: comp.compensatorio,
    compensatorioMode: comp.compensatorioMode,
  };
}
