import {
  applyRotational2x2x2,
  buildInitialDays,
  calculateBenefitsAndEmployerCost,
  calculatePayroll,
  convertInputDate,
  formatCOP,
  formatHalfHour,
  formatHours,
  getLegalValuesForDate,
  getNetWorkedHours,
  normalizeHalfHour,
  normalizeRestDayOfWeek,
  roundToHalf,
} from './payroll.js';

export const WEEKDAY_REST_OPTIONS = [
  { value: 0, label: 'Domingo (estándar)', shortLabel: 'Dom' },
  { value: 1, label: 'Lunes (pactado)', shortLabel: 'Lun' },
  { value: 2, label: 'Martes (pactado)', shortLabel: 'Mar' },
  { value: 3, label: 'Miércoles (pactado)', shortLabel: 'Mié' },
  { value: 4, label: 'Jueves (pactado)', shortLabel: 'Jue' },
  { value: 5, label: 'Viernes (pactado)', shortLabel: 'Vie' },
  { value: 6, label: 'Sábado (pactado)', shortLabel: 'Sáb' },
];

export function getWeekdayRestOption(dayOfWeek = 0) {
  const safe = normalizeRestDayOfWeek(dayOfWeek);
  return WEEKDAY_REST_OPTIONS.find((opt) => opt.value === safe) || WEEKDAY_REST_OPTIONS[0];
}

export const SHIFT_PATTERNS = [
  {
    id: 'l_s_6x8_legacy',
    label: 'L–S 6×8 sin rediseñar (48 h/sem)',
    shortLabel: 'L–S 6×8 (48 h)',
    description: '07:00–15:00 sin almuerzo · genera 1 h extra/día desde jul 2026',
    config: {
      startHour: 7,
      endHour: 15,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: false,
    },
  },
  {
    id: 'l_s_6x7',
    label: 'L–S 6×7 estándar (42 h/sem)',
    shortLabel: 'L–S 6×7 (42 h)',
    description: '07:00–14:00 sin almuerzo · jornada máxima 42 h sin extras',
    config: {
      startHour: 7,
      endHour: 14,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: false,
    },
  },
  {
    id: 'l_v_5x8',
    label: 'Oficina L–V 5×8 (40 h/sem)',
    shortLabel: 'L–V 5×8 (40 h)',
    description: '08:00–17:00 · 1 h almuerzo · descansa sábados y domingos',
    config: {
      startHour: 8,
      endHour: 17,
      fridayEndHour: null,
      lunchHours: 1,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: true,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: false,
    },
  },
  {
    id: 'l_v_flex_42',
    label: 'L–V Flexible 42 h (8,5 h L–J + 8 h V)',
    shortLabel: 'L–V Flexible (42 h)',
    description: '08:00–17:30 L–J y 08:00–17:00 V · 1 h alm. · sin extras (Art. 161)',
    config: {
      startHour: 8,
      endHour: 17.5,
      fridayEndHour: 17,
      lunchHours: 1,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: true,
      flexibleSchedule: true,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: false,
    },
  },
  {
    id: 'afternoon_night',
    label: 'Tarde-Noche L–S (14:00–21:00 · 42 h)',
    shortLabel: 'Tarde 14–21 (noct.)',
    description: 'Activa 2 h/día de recargo nocturno 35% (Ley 2466 desde 19:00)',
    config: {
      startHour: 14,
      endHour: 21,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: false,
    },
  },
  {
    id: 'afternoon_day',
    label: 'Tarde Diurna L–S (12:00–19:00 · 42 h)',
    shortLabel: 'Tarde 12–19 (diurna)',
    description: 'Mismas 42 h/sem terminando antes de las 19:00 · 0 recargo nocturno',
    config: {
      startHour: 12,
      endHour: 19,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: false,
    },
  },
  {
    id: 'sunday_work_sun_rest',
    label: 'Con domingos · descanso domingo (libre martes)',
    shortLabel: 'Domingos (recargo dom.)',
    description: 'Trabaja domingos 07:00–14:00 (recargo 90%/100%) y descansa martes',
    config: {
      startHour: 7,
      endHour: 14,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: false,
      skipHolidays: true,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: 2,
      isRotational: false,
    },
  },
  {
    id: 'sunday_work_weekday_rest',
    label: 'Con domingos · descanso pactado martes (Art. 179)',
    shortLabel: 'Domingos (desc. martes)',
    description: 'Mismos días (libre martes), descanso obligatorio pactado el martes',
    config: {
      startHour: 7,
      endHour: 14,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 2,
      offDayOfWeek: null,
      isRotational: false,
    },
  },
  {
    id: 'rotational_2x2x2',
    label: 'Rotativo 2×2×2 (12 h · 2d / 2n / 2 lib.)',
    shortLabel: 'Rotativo 2×2×2 (12 h)',
    description: '2 días 06:00–18:00, 2 noches 18:00–06:00, 2 libres',
    config: {
      startHour: 6,
      endHour: 18,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: false,
      skipHolidays: false,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: true,
    },
  },
  {
    id: 'current',
    label: 'Mi horario actual (de la calculadora)',
    shortLabel: 'Mi horario actual',
    description: 'Proyecta el horario configurado en la pestaña Calculadora al mes completo',
    config: null,
  },
];

export const SHIFT_PATTERN_MAP = Object.fromEntries(
  SHIFT_PATTERNS.map((pattern) => [pattern.id, pattern])
);

export const QUICK_COMPARISONS = [
  {
    id: 'ley2101_6x8_vs_6x7',
    label: '6×8 vs 6×7 (Ley 2101)',
    patternA: 'l_s_6x8_legacy',
    patternB: 'l_s_6x7',
  },
  {
    id: 'ley2466_afternoon',
    label: '14–21 vs 12–19 (Ley 2466)',
    patternA: 'afternoon_night',
    patternB: 'afternoon_day',
  },
  {
    id: 'art179_sunday_rest',
    label: 'Domingos: Dom vs Mar (Art. 179)',
    patternA: 'sunday_work_sun_rest',
    patternB: 'sunday_work_weekday_rest',
  },
  {
    id: 'flex_vs_6x7',
    label: '6×7 vs L–V Flexible 42 h',
    patternA: 'l_s_6x7',
    patternB: 'l_v_flex_42',
  },
];

export function createScenarioFromPattern(patternId = 'l_s_6x7') {
  const pattern = SHIFT_PATTERN_MAP[patternId] || SHIFT_PATTERN_MAP.l_s_6x7;
  if (pattern.id === 'current') {
    return {
      patternId: 'current',
      label: pattern.label,
      shortLabel: pattern.shortLabel,
      startHour: 7,
      endHour: 14,
      fridayEndHour: null,
      lunchHours: 0,
      skipRestDays: true,
      skipHolidays: true,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek: 0,
      offDayOfWeek: null,
      isRotational: false,
    };
  }
  return {
    patternId: pattern.id,
    label: pattern.label,
    shortLabel: pattern.shortLabel,
    ...pattern.config,
  };
}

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

export function formatYearMonthLabel(yearMonth) {
  const safe = normalizeYearMonth(yearMonth);
  const dateObj = convertInputDate(`${safe}-01`);
  const formatted = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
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
  const resolvedScenario =
    typeof scenario === 'string'
      ? createScenarioFromPattern(scenario)
      : scenario || createScenarioFromPattern('l_s_6x7');

  if (resolvedScenario.patternId === 'current') {
    return projectCurrentDaysToMonth(startDateStr, currentContext);
  }

  const mandatoryRestDayOfWeek = normalizeRestDayOfWeek(
    resolvedScenario.mandatoryRestDayOfWeek ?? 0
  );
  const skipSaturdays = Boolean(resolvedScenario.skipSaturdays);
  const workWeekDays = skipSaturdays ? 5 : 6;
  const flexibleSchedule = skipSaturdays && Boolean(resolvedScenario.flexibleSchedule);

  if (resolvedScenario.isRotational) {
    const base = buildInitialDays(startDateStr, {
      periodType: 'mensual',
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
      flexibleSchedule: false,
      mandatoryRestDayOfWeek,
      projectedFromPeriod: false,
    };
  }

  const startHour = normalizeHalfHour(resolvedScenario.startHour, 7);
  const endHour = normalizeHalfHour(resolvedScenario.endHour, 14);
  const lunchHours = Math.max(0, roundToHalf(Number(resolvedScenario.lunchHours) || 0));
  const skipRestDays = Boolean(resolvedScenario.skipRestDays);
  const skipHolidays = resolvedScenario.skipHolidays !== false;
  const offDayOfWeek =
    resolvedScenario.offDayOfWeek !== null && resolvedScenario.offDayOfWeek !== undefined
      ? normalizeRestDayOfWeek(resolvedScenario.offDayOfWeek)
      : null;

  const baseDays = buildInitialDays(startDateStr, {
    periodType: 'mensual',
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
    workWeekDays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
    projectedFromPeriod: false,
  };
}

export function applyScenarioToPeriodDays(startDateStr, periodType, scenario) {
  const resolvedScenario =
    typeof scenario === 'string'
      ? createScenarioFromPattern(scenario)
      : scenario || createScenarioFromPattern('l_s_6x7');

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
      activePreset: 'rotational_2x2x2',
      skipRestDays: false,
      skipSaturdays: false,
      flexibleSchedule: false,
      mandatoryRestDayOfWeek,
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
    return { ...nextDay, numHours: getNetWorkedHours(nextDay) };
  });

  return {
    days,
    activePreset: null,
    skipRestDays,
    skipSaturdays,
    flexibleSchedule,
    mandatoryRestDayOfWeek,
  };
}

export function describeScenarioSchedule(scenario) {
  if (!scenario) return '';
  if (scenario.patternId === 'current') return 'Horario actual de la calculadora';
  if (scenario.isRotational) return '2d (06:00–18:00) · 2n (18:00–06:00) · 2 libres';

  const hoursLabel =
    scenario.fridayEndHour !== null && scenario.fridayEndHour !== undefined
      ? `${formatHalfHour(scenario.startHour)}–${formatHalfHour(scenario.endHour)} L–J · ${formatHalfHour(scenario.startHour)}–${formatHalfHour(scenario.fridayEndHour)} V`
      : `${formatHalfHour(scenario.startHour)}–${formatHalfHour(scenario.endHour)}`;
  const lunchLabel = scenario.lunchHours > 0 ? ` · ${formatHours(scenario.lunchHours)} h alm.` : '';
  const restOpt = getWeekdayRestOption(scenario.mandatoryRestDayOfWeek);
  const restLabel = ` · Desc. oblig.: ${restOpt.shortLabel}`;
  const weekLabel = scenario.skipSaturdays
    ? scenario.flexibleSchedule
      ? ' · L–V flex.'
      : ' · L–V'
    : ' · 6 días';

  return `${hoursLabel}${lunchLabel}${weekLabel}${restLabel}`;
}

export function simulateMonthlyPattern({
  yearMonth,
  salaryMonth,
  auxilioTransporteMonth,
  scenario,
  currentContext = null,
  arlRiskClass = 1,
  exonerated = true,
  headcount = 1,
}) {
  const safeYearMonth = normalizeYearMonth(yearMonth);
  const safeHeadcount = Math.max(1, Math.min(500, Math.floor(Number(headcount) || 1)));
  const resolvedScenario =
    typeof scenario === 'string'
      ? createScenarioFromPattern(scenario)
      : scenario || createScenarioFromPattern('l_s_6x7');

  const built = buildScenarioDays(safeYearMonth, resolvedScenario, currentContext);

  const payroll = calculatePayroll({
    salaryMonth,
    auxilioTransporteMonth,
    days: built.days,
    periodType: 'mensual',
    workWeekDays: built.workWeekDays,
    flexibleSchedule: built.flexibleSchedule,
    mandatoryRestDayOfWeek: built.mandatoryRestDayOfWeek,
  });

  const employer = calculateBenefitsAndEmployerCost(payroll, {
    arlRiskClass,
    exonerated,
  });

  const h = payroll.sumTotalTipoHora;
  const ordinaryHours = h.ordinaria;
  const overtimeHours =
    h.extra_diurna + h.extra_nocturna + h.extra_dominical_diurna + h.extra_dominical_nocturna;
  const surchargeHours = h.recargo_nocturno + h.dominical_diurna + h.dominical_nocturna;
  const nightHours =
    h.recargo_nocturno + h.extra_nocturna + h.dominical_nocturna + h.extra_dominical_nocturna;
  const sundayHolidayHours =
    h.dominical_diurna +
    h.extra_dominical_diurna +
    h.dominical_nocturna +
    h.extra_dominical_nocturna;
  const totalWorkedHours = ordinaryHours + overtimeHours + surchargeHours;
  const totalWorkedDays = built.days.filter((d) => d.worked && d.numHours > 0).length;

  const employerCostPerEmployee = employer.costoTotalEmpresa;
  const employerCostTeam = employerCostPerEmployee * safeHeadcount;
  const employerCostAnnual = employerCostTeam * 12;
  const effectiveHourlyCost = totalWorkedHours > 0 ? employerCostPerEmployee / totalWorkedHours : 0;

  const basicAndTransport = payroll.pagoDias + payroll.pagoDiasTransporte;
  const surchargesAndOvertime = payroll.pagoHoras;
  const benefitsAndContributions = employer.aportesEmpleador.total + employer.prestaciones.total;

  return {
    yearMonth: safeYearMonth,
    startDate: built.days[0]?.date || `${safeYearMonth}-01`,
    endDate: built.days[built.days.length - 1]?.date || `${safeYearMonth}-30`,
    patternId: resolvedScenario.patternId || 'custom',
    label: resolvedScenario.label || 'Escenario personalizado',
    shortLabel: resolvedScenario.shortLabel || resolvedScenario.label || 'Personalizado',
    scheduleSummary: describeScenarioSchedule(resolvedScenario),
    projectedFromPeriod: built.projectedFromPeriod,
    headcount: safeHeadcount,
    days: built.days,
    payroll,
    employer,
    totalWorkedDays,
    totalWorkedHours,
    ordinaryHours,
    overtimeHours,
    surchargeHours,
    nightHours,
    sundayHolidayHours,
    employerCostPerEmployee,
    employerCostTeam,
    employerCostAnnual,
    effectiveHourlyCost,
    employeeNetPay: payroll.salarioTotal,
    employeeGrossPay: payroll.totalDevengado,
    basicAndTransport,
    surchargesAndOvertime,
    benefitsAndContributions,
    saludRate: payroll.saludRate,
    fspRate: payroll.fspRate,
    exonerationMode: employer.exonerationMode,
    employerExcessIbc: employer.employerExcessIbc,
    is2027HealthReform: payroll.is2027HealthReform,
    hasOvertimeCapWarning: payroll.hasOvertimeCapWarning,
    overtimeDailyExceededCount: payroll.overtimeDailyExceeded.length,
    overtimeWeeklyExceededCount: payroll.overtimeWeeklyExceeded.length,
    mandatoryRestDayOfWeek: built.mandatoryRestDayOfWeek,
    workWeekDays: built.workWeekDays,
    flexibleSchedule: built.flexibleSchedule,
  };
}

export function compareMonthlyScenarios(simA, simB) {
  const employerDiffMonth = simB.employerCostPerEmployee - simA.employerCostPerEmployee;
  const employerDiffTeam = simB.employerCostTeam - simA.employerCostTeam;
  const employerDiffAnnual = simB.employerCostAnnual - simA.employerCostAnnual;
  const employerDiffPercent =
    simA.employerCostPerEmployee > 0
      ? (employerDiffMonth / simA.employerCostPerEmployee) * 100
      : 0;

  const employeeNetDiffMonth = simB.employeeNetPay - simA.employeeNetPay;
  const employeeGrossDiffMonth = simB.employeeGrossPay - simA.employeeGrossPay;
  const surchargesDiffMonth = simB.surchargesAndOvertime - simA.surchargesAndOvertime;
  const benefitsAndContributionsDiffMonth =
    simB.benefitsAndContributions - simA.benefitsAndContributions;
  const workedHoursDiff = simB.totalWorkedHours - simA.totalWorkedHours;
  const overtimeHoursDiff = simB.overtimeHours - simA.overtimeHours;
  const hourlyCostDiff = simB.effectiveHourlyCost - simA.effectiveHourlyCost;

  const cheaperScenario =
    employerDiffMonth < -1 ? 'B' : employerDiffMonth > 1 ? 'A' : 'tie';

  const avoids2027MarginalTax =
    simA.exonerationMode === 'marginal_2027' && simB.exonerationMode === 'full';
  const triggers2027MarginalTax =
    simA.exonerationMode === 'full' && simB.exonerationMode === 'marginal_2027';
  const avoidsHealthBracketJump = simA.is2027HealthReform && simB.saludRate < simA.saludRate;
  const triggersHealthBracketJump = simA.is2027HealthReform && simB.saludRate > simA.saludRate;
  const avoidsFsp = simA.fspRate > 0 && simB.fspRate < simA.fspRate;
  const triggersFsp = simB.fspRate > simA.fspRate;
  const resolvesOvertimeCap = simA.hasOvertimeCapWarning && !simB.hasOvertimeCapWarning;
  const triggersOvertimeCap = !simA.hasOvertimeCapWarning && simB.hasOvertimeCapWarning;

  const insights = [];
  if (avoids2027MarginalTax) {
    insights.push({
      type: 'positive',
      code: 'avoids_2027_marginal',
      text: `El Escenario B mantiene el IBC en ≤ 3 SMMLV y evita el aporte marginal 2027 del 23% (15% salud + 3% SENA + 5% ICBF sobre ${formatCOP(simA.employerExcessIbc)} de exceso).`,
    });
  } else if (triggers2027MarginalTax) {
    insights.push({
      type: 'warning',
      code: 'triggers_2027_marginal',
      text: `El Escenario B supera 3 SMMLV de IBC y activa el aporte marginal 2027 del 23% sobre ${formatCOP(simB.employerExcessIbc)} de exceso.`,
    });
  }

  if (avoidsHealthBracketJump) {
    insights.push({
      type: 'positive',
      code: 'avoids_health_jump',
      text: `La salud del empleado baja de ${(simA.saludRate * 100).toFixed(1).replace('.', ',')}% a ${(simB.saludRate * 100).toFixed(1).replace('.', ',')}% (tarifa progresiva 2027).`,
    });
  } else if (triggersHealthBracketJump) {
    insights.push({
      type: 'warning',
      code: 'triggers_health_jump',
      text: `La salud del empleado sube de ${(simA.saludRate * 100).toFixed(1).replace('.', ',')}% a ${(simB.saludRate * 100).toFixed(1).replace('.', ',')}% sobre todo el IBC (tarifa progresiva 2027).`,
    });
  }

  if (avoidsFsp) {
    insights.push({
      type: 'positive',
      code: 'avoids_fsp',
      text: 'El Escenario B evita cruzar el umbral de 4 SMMLV del Fondo de Solidaridad Pensional (1%).',
    });
  } else if (triggersFsp) {
    insights.push({
      type: 'warning',
      code: 'triggers_fsp',
      text: 'El Escenario B cruza 4 SMMLV y activa el descuento del Fondo de Solidaridad Pensional.',
    });
  }

  if (resolvesOvertimeCap) {
    insights.push({
      type: 'positive',
      code: 'resolves_overtime_cap',
      text: 'El Escenario B elimina el exceso sobre el tope legal de horas extras (2 h/día · 12 h/sem, CST Art. 161).',
    });
  } else if (triggersOvertimeCap) {
    insights.push({
      type: 'warning',
      code: 'triggers_overtime_cap',
      text: 'El Escenario B excede el tope legal de horas extras (2 h/día o 12 h/sem, CST Art. 161).',
    });
  }

  return {
    employerDiffMonth,
    employerDiffTeam,
    employerDiffAnnual,
    employerDiffPercent,
    employeeNetDiffMonth,
    employeeGrossDiffMonth,
    surchargesDiffMonth,
    benefitsAndContributionsDiffMonth,
    workedHoursDiff,
    overtimeHoursDiff,
    hourlyCostDiff,
    cheaperScenario,
    avoids2027MarginalTax,
    triggers2027MarginalTax,
    avoidsHealthBracketJump,
    triggersHealthBracketJump,
    avoidsFsp,
    triggersFsp,
    resolvesOvertimeCap,
    triggersOvertimeCap,
    insights,
  };
}

export function getBenchmarkMonthOptions(today = new Date()) {
  const currentYm = normalizeYearMonth(null, today);
  const currentLegal = getLegalValuesForDate(today);
  const legal2027 = getLegalValuesForDate(2027);
  return [
    {
      id: 'today',
      label: `Mes actual (${currentYm})`,
      yearMonth: currentYm,
      year: currentLegal.year,
      smmlv: currentLegal.smmlv,
      auxilioTransporte: currentLegal.auxilioTransporte,
    },
    {
      id: 'jan_2027',
      label: 'Ene 2027 · Reforma salud',
      yearMonth: '2027-01',
      year: 2027,
      smmlv: legal2027.smmlv,
      auxilioTransporte: legal2027.auxilioTransporte,
    },
    {
      id: 'jul_2027',
      label: 'Jul 2027 · Dominical 100%',
      yearMonth: '2027-07',
      year: 2027,
      smmlv: legal2027.smmlv,
      auxilioTransporte: legal2027.auxilioTransporte,
    },
  ];
}

export function buildComparisonSummary(simA, simB, comparison) {
  const monthLabel = formatYearMonthLabel(simA.yearMonth);
  const sign = (val) => (val > 0 ? `+${formatCOP(val)}` : formatCOP(val));
  const pctStr = `${comparison.employerDiffPercent > 0 ? '+' : ''}${comparison.employerDiffPercent.toFixed(1).replace('.', ',')}%`;
  const teamLabel =
    simA.headcount > 1 ? ` · Equipo de ${simA.headcount} empleados` : ' · 1 empleado';

  const headline =
    comparison.cheaperScenario === 'B'
      ? `Ahorro con Escenario B: ${formatCOP(Math.abs(comparison.employerDiffMonth))}/mes por empleado (${pctStr})`
      : comparison.cheaperScenario === 'A'
        ? `Sobrecosto con Escenario B: +${formatCOP(comparison.employerDiffMonth)}/mes por empleado (${pctStr})`
        : 'Sin diferencia significativa de costo empresa entre ambos escenarios';

  const lines = [
    `Comparativa de turnos (What-If) · ${monthLabel}${teamLabel}`,
    `Reglas aplicadas: jornada ${simA.payroll.horasSemanales} h/sem (divisor ${simA.payroll.horasMensuales}) · nocturno ${simA.payroll.nightStartHour}:00 · dominical ${simA.payroll.recargoDominicalPercent}%`,
    '',
    `Escenario A (Actual): ${simA.label}`,
    `  Horario: ${simA.scheduleSummary}`,
    `  Horas: ${formatHours(simA.totalWorkedHours)} h (${formatHours(simA.overtimeHours)} h extras · ${formatHours(simA.surchargeHours)} h recargos)`,
    `  Costo total empresa / emp.: ${formatCOP(simA.employerCostPerEmployee)} (${formatCOP(simA.effectiveHourlyCost)}/h)`,
    `  Neto estimado empleado: ${formatCOP(simA.employeeNetPay)}`,
    '',
    `Escenario B (Propuesto): ${simB.label}`,
    `  Horario: ${simB.scheduleSummary}`,
    `  Horas: ${formatHours(simB.totalWorkedHours)} h (${formatHours(simB.overtimeHours)} h extras · ${formatHours(simB.surchargeHours)} h recargos)`,
    `  Costo total empresa / emp.: ${formatCOP(simB.employerCostPerEmployee)} (${formatCOP(simB.effectiveHourlyCost)}/h)`,
    `  Neto estimado empleado: ${formatCOP(simB.employeeNetPay)}`,
    '',
    `RESULTADO:`,
    `- ${headline}`,
    ...(simA.headcount > 1
      ? [`- Impacto equipo mensual (×${simA.headcount}): ${sign(comparison.employerDiffTeam)}`]
      : []),
    `- Proyección 12 meses${simA.headcount > 1 ? ` (×${simA.headcount})` : ''}: ${sign(comparison.employerDiffAnnual)}`,
    `- Diferencia en neto del empleado: ${sign(comparison.employeeNetDiffMonth)}/mes`,
  ];

  if (comparison.insights.length > 0) {
    lines.push('');
    lines.push('ALERTAS E IMPACTOS LEGALES:');
    for (const insight of comparison.insights) {
      lines.push(`- ${insight.text}`);
    }
  }

  return lines.join('\n');
}
