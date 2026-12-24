import { normalizeRestDayOfWeek } from '../payroll/calendar.js';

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
