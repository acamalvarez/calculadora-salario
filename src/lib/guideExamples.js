import {
  EMPTY_MANUAL_HOURS,
  EMPTY_NOVEDADES,
  applyPartTimeDaysPerWeek,
  buildDaysForPreset,
  clearAllDays,
  convertInputDate,
  getInitialPeriodDate,
  getLegalValuesForDate,
  getNetWorkedHours,
} from './payroll.js';

export const GUIDED_EXAMPLES = [
  {
    id: 'office_quincenal',
    title: 'Empleado de oficina (L–V, quincenal)',
    badge: 'Tiempo completo',
    summary: 'Jornada de 08:00 a 17:00 con 1 h de almuerzo, SMMLV vigente y descanso sábados, domingos y festivos.',
    highlights: ['Calendario diario', 'Oficina L–V', 'Quincenal'],
    targetTab: 'calculator',
    ctaLabel: 'Probar este ejemplo',
  },
  {
    id: 'rotational_mensual',
    title: 'Turno rotativo 2×2×2 con domingos',
    badge: 'Recargos y noches',
    summary: 'Ciclo continuo de 2 días (12 h), 2 noches (12 h) y 2 libres durante todo el mes. Ideal para ver etiquetas RN, DD y DN.',
    highlights: ['Mensual', 'Rotativo 2×2×2', 'Cruces (+1d)'],
    targetTab: 'calculator',
    ctaLabel: 'Probar este ejemplo',
  },
  {
    id: 'totals_overtime',
    title: 'Verificar extras de mi desprendible',
    badge: 'Modo rápido',
    summary: 'Salario de $2.500.000 con horas acumuladas ya listas: 6 h RN, 4 h HED y 7 h dominicales diurnas.',
    highlights: ['Totales del periodo', 'Quincenal', 'Decimales libres'],
    targetTab: 'calculator',
    ctaLabel: 'Probar este ejemplo',
  },
  {
    id: 'domestic_part_time',
    title: 'Trabajo por días (servicio doméstico, 2 d/sem)',
    badge: 'Cotizante 51',
    summary: 'Salario mínimo diario proporcional, descanso dominical (+1/6), auxilio por días asistidos y Planilla PILA mensual.',
    highlights: ['Trabajo por días', 'Mensual', 'PILA por semanas'],
    targetTab: 'calculator',
    ctaLabel: 'Probar este ejemplo',
  },
  {
    id: 'optimizer_compare',
    title: 'Comparar dos turnos como empleador',
    badge: 'What-If',
    summary: 'Abre el Optimizador de turnos comparando L–S 6×8 (con extras) frente a L–S 6×7 (42 h sin extras).',
    highlights: ['Optimizador', 'Costo empresa', 'Ahorro anual'],
    targetTab: 'optimizer',
    patternA: 'l_s_6x8_legacy',
    patternB: 'l_s_6x7',
    ctaLabel: 'Abrir comparativa',
  },
];

function countWorkedDays(days) {
  return days.filter((d) => d.worked !== false && getNetWorkedHours(d) > 0).length;
}

export function buildGuidedExampleState(exampleId, referenceDate = new Date()) {
  const meta = GUIDED_EXAMPLES.find((item) => item.id === exampleId);
  if (!meta) return null;

  if (meta.targetTab === 'optimizer') {
    return {
      meta,
      targetTab: 'optimizer',
      patternA: meta.patternA,
      patternB: meta.patternB,
    };
  }

  if (exampleId === 'office_quincenal') {
    const startDate = getInitialPeriodDate(referenceDate, 'quincenal');
    const legal = getLegalValuesForDate(convertInputDate(startDate));
    const days = buildDaysForPreset(startDate, 'office', {
      periodType: 'quincenal',
      skipRestDays: true,
      skipSaturdays: true,
      mandatoryRestDayOfWeek: 0,
    });
    return {
      meta,
      targetTab: 'calculator',
      state: {
        periodType: 'quincenal',
        inputMode: 'daily',
        contractType: 'tiempo_completo',
        dailySalary: String(Math.round(legal.smmlv / 30)),
        includeProportionalSundayRest: true,
        hasSubsidizedOrBeneficiaryHealth: true,
        monthlyWorkedDaysOverride: '',
        manualWorkedDays: '',
        partTimeDaysPerWeek: 1,
        manualHours: { ...EMPTY_MANUAL_HOURS },
        salaryMonth: String(legal.smmlv),
        auxilioTransporte: String(legal.auxilioTransporte),
        startDate,
        skipRestDays: true,
        skipSaturdays: true,
        flexibleSchedule: false,
        mandatoryRestDayOfWeek: 0,
        activePreset: 'office',
        days,
        compensatorio: '0',
        compensatorioMode: 'habitual',
        novedades: { ...EMPTY_NOVEDADES },
      },
    };
  }

  if (exampleId === 'rotational_mensual') {
    const startDate = getInitialPeriodDate(referenceDate, 'mensual');
    const legal = getLegalValuesForDate(convertInputDate(startDate));
    const days = buildDaysForPreset(startDate, 'rotational_2x2x2', {
      periodType: 'mensual',
      skipRestDays: false,
      skipSaturdays: false,
      mandatoryRestDayOfWeek: 0,
    });
    return {
      meta,
      targetTab: 'calculator',
      state: {
        periodType: 'mensual',
        inputMode: 'daily',
        contractType: 'tiempo_completo',
        dailySalary: String(Math.round(legal.smmlv / 30)),
        includeProportionalSundayRest: true,
        hasSubsidizedOrBeneficiaryHealth: true,
        monthlyWorkedDaysOverride: '',
        manualWorkedDays: '',
        partTimeDaysPerWeek: 1,
        manualHours: { ...EMPTY_MANUAL_HOURS },
        salaryMonth: String(legal.smmlv),
        auxilioTransporte: String(legal.auxilioTransporte),
        startDate,
        skipRestDays: false,
        skipSaturdays: false,
        flexibleSchedule: false,
        mandatoryRestDayOfWeek: 0,
        activePreset: 'rotational_2x2x2',
        days,
        compensatorio: '0',
        compensatorioMode: 'habitual',
        novedades: { ...EMPTY_NOVEDADES },
      },
    };
  }

  if (exampleId === 'totals_overtime') {
    const startDate = getInitialPeriodDate(referenceDate, 'quincenal');
    const legal = getLegalValuesForDate(convertInputDate(startDate));
    const salaryNum = 2500000;
    const auxilio = salaryNum <= 2 * legal.smmlv ? String(legal.auxilioTransporte) : '0';
    const days = buildDaysForPreset(startDate, 'morning', {
      periodType: 'quincenal',
      skipRestDays: true,
      skipSaturdays: false,
      mandatoryRestDayOfWeek: 0,
    });
    return {
      meta,
      targetTab: 'calculator',
      state: {
        periodType: 'quincenal',
        inputMode: 'totals',
        contractType: 'tiempo_completo',
        dailySalary: String(Math.round(legal.smmlv / 30)),
        includeProportionalSundayRest: true,
        hasSubsidizedOrBeneficiaryHealth: true,
        monthlyWorkedDaysOverride: '',
        manualWorkedDays: '',
        partTimeDaysPerWeek: 1,
        manualHours: {
          ...EMPTY_MANUAL_HOURS,
          recargo_nocturno: 6,
          extra_diurna: 4,
          dominical_diurna: 7,
        },
        salaryMonth: String(salaryNum),
        auxilioTransporte: auxilio,
        startDate,
        skipRestDays: true,
        skipSaturdays: false,
        flexibleSchedule: false,
        mandatoryRestDayOfWeek: 0,
        activePreset: 'morning',
        days,
        compensatorio: '0',
        compensatorioMode: 'habitual',
        novedades: { ...EMPTY_NOVEDADES },
      },
    };
  }

  if (exampleId === 'domestic_part_time') {
    const startDate = getInitialPeriodDate(referenceDate, 'mensual');
    const legal = getLegalValuesForDate(convertInputDate(startDate));
    const baseDays = clearAllDays(
      buildDaysForPreset(startDate, null, {
        periodType: 'mensual',
        skipRestDays: true,
        skipSaturdays: false,
        mandatoryRestDayOfWeek: 0,
      })
    );
    const days = applyPartTimeDaysPerWeek(baseDays, 2);
    return {
      meta,
      targetTab: 'calculator',
      state: {
        periodType: 'mensual',
        inputMode: 'daily',
        contractType: 'por_dias',
        dailySalary: String(Math.round(legal.smmlv / 30)),
        includeProportionalSundayRest: true,
        hasSubsidizedOrBeneficiaryHealth: true,
        monthlyWorkedDaysOverride: '',
        manualWorkedDays: String(countWorkedDays(days)),
        partTimeDaysPerWeek: 2,
        manualHours: { ...EMPTY_MANUAL_HOURS },
        salaryMonth: String(legal.smmlv),
        auxilioTransporte: String(legal.auxilioTransporte),
        startDate,
        skipRestDays: true,
        skipSaturdays: false,
        flexibleSchedule: false,
        mandatoryRestDayOfWeek: 0,
        activePreset: null,
        days,
        compensatorio: '0',
        compensatorioMode: 'habitual',
        novedades: { ...EMPTY_NOVEDADES },
      },
    };
  }

  return null;
}
