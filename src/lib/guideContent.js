export const SURCHARGE_BADGE_META = [
  {
    key: 'recargo_nocturno',
    short: 'RN',
    title: 'Recargo nocturno',
    cls: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
    when: 'Hora ordinaria trabajada en horario nocturno (desde la hora legal de inicio nocturno hasta las 06:00).',
    isSurchargeOnly: true,
    formulaType: 'rn',
  },
  {
    key: 'extra_diurna',
    short: 'HED',
    title: 'Hora extra diurna',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
    when: 'Hora que supera la jornada diaria o semanal en horario diurno (o en sábado si descansas sábados L–V).',
    isSurchargeOnly: false,
    formulaType: 'hed',
  },
  {
    key: 'extra_nocturna',
    short: 'HEN',
    title: 'Hora extra nocturna',
    cls: 'bg-purple-50 text-purple-800 border-purple-200/80',
    when: 'Hora extra trabajada dentro de la franja nocturna.',
    isSurchargeOnly: false,
    formulaType: 'hen',
  },
  {
    key: 'dominical_diurna',
    short: 'DD',
    title: 'Dominical / festivo diurno',
    cls: 'bg-amber-50 text-amber-900 border-amber-200/80',
    when: 'Hora ordinaria diurna en domingo (o día de descanso obligatorio pactado) o en festivo oficial.',
    isSurchargeOnly: false,
    formulaType: 'dd',
  },
  {
    key: 'dominical_nocturna',
    short: 'DN',
    title: 'Dominical / festivo nocturno',
    cls: 'bg-orange-50 text-orange-900 border-orange-200/80',
    when: 'Hora ordinaria nocturna trabajada en domingo, día de descanso pactado o festivo oficial.',
    isSurchargeOnly: false,
    formulaType: 'dn',
  },
  {
    key: 'extra_dominical_diurna',
    short: 'HEDD',
    title: 'Extra dominical / festivo diurna',
    cls: 'bg-rose-50 text-rose-800 border-rose-200/80',
    when: 'Hora que excede la jornada ordinaria en un domingo o festivo, en horario diurno.',
    isSurchargeOnly: false,
    formulaType: 'hedd',
  },
  {
    key: 'extra_dominical_nocturna',
    short: 'HEDN',
    title: 'Extra dominical / festivo nocturna',
    cls: 'bg-rose-100 text-rose-900 border-rose-300/80',
    when: 'Hora que excede la jornada ordinaria en un domingo o festivo, dentro de la franja nocturna.',
    isSurchargeOnly: false,
    formulaType: 'hedn',
  },
];

export const EXTRA_SCHEDULE_MARKERS = [
  {
    badge: '+1d',
    title: 'Turno que cruza medianoche',
    cls: 'bg-slate-100 text-slate-700 border-slate-200/90',
    description:
      'La hora de salida cae al día siguiente (ej. 22:00 a 06:00). Si el día siguiente es domingo o festivo, esas horas se liquidan automáticamente como dominicales/festivas.',
  },
  {
    badge: 'Tope extra',
    title: 'Límite legal de horas extras',
    cls: 'bg-amber-100 text-amber-900 border-amber-300/80',
    description:
      'Aviso informativo cuando se superan las 2 horas extras al día o 12 horas extras por semana (Ley 50 de 1990, Art. 22). La calculadora igual te muestra el valor estimado.',
  },
];

export const CALCULATOR_STEPS = [
  {
    number: 1,
    title: 'Datos base y periodo',
    description:
      'Elige si el contrato es de Tiempo completo (salario mensual fijo) o Trabajo por días (Cotizante 51), ingresa tu salario y auxilio de transporte, y selecciona la frecuencia (semanal, 10 días, quincenal o mensual) y la fecha de inicio.',
    tip: 'El botón "Usar SMMLV" completa automáticamente el salario mínimo y el auxilio de transporte vigentes para el año de la fecha elegida.',
  },
  {
    number: 2,
    title: 'Elige cómo ingresar tus horas',
    description:
      'Usa Calendario diario si quieres marcar turnos reales por fecha (inicio, salida y almuerzo). Usa Totales del periodo si ya tienes tu colilla o un resumen con horas acumuladas.',
    tip: 'Si ya llenaste el Calendario diario y cambias a Totales del periodo, puedes traer esas horas en un clic con el botón "Traer del horario diario".',
  },
  {
    number: 3,
    title: 'Ajusta turnos, novedades y compensatorio',
    description:
      'Aplica un turno rápido (Oficina L–V, Mañana, Tarde, Noche o Rotativo 2×2×2) y edita solo los días distintos en bloques de 30 minutos. Registra incapacidades, ausencias o vacaciones en "Novedades del periodo" y horas compensadas abajo.',
    tip: 'Usa el icono de copiar en una fila para aplicar ese mismo horario a todos los días trabajados. Para turnos nocturnos que terminan al día siguiente, elige la salida con etiqueta (+1d).',
  },
  {
    number: 4,
    title: 'Lee tu desprendible, prestaciones y comparte',
    description:
      'El panel derecho actualiza al instante tu neto estimado, el desglose de devengados y deducciones (salud, pensión y FSP). Abre "Prestaciones sociales y costo empresa" para ver provisiones y aportes del empleador.',
    tip: 'Puedes copiar un resumen en texto plano, generar un enlace para compartir tu configuración exacta o imprimir / guardar como PDF con el detalle de turnos.',
  },
];

export const INPUT_MODE_COMPARISON = [
  {
    id: 'daily',
    label: 'Calendario diario',
    bestFor: 'Calcular turnos día por día, rotativos, nocturnos o verificar festivos exactos.',
    autoCalculates: 'Separa automáticamente recargo nocturno, extras, domingos, 19 festivos oficiales y cruces de medianoche (+1d).',
    keyAdvantage: 'Muestra etiquetas por cada día (RN, HED, DD…) y permite imprimir el detalle completo de turnos.',
  },
  {
    id: 'totals',
    label: 'Totales del periodo',
    bestFor: 'Validar rápidamente un desprendible cuando ya sabes cuántas horas extras o recargos hiciste.',
    autoCalculates: 'Multiplica cada categoría por el porcentaje legal vigente en la fecha inicial (admite decimales como 1,5 h o 2,25 h).',
    keyAdvantage: 'Mucho más rápido si no necesitas reconstruir el calendario de cada fecha.',
  },
];

export const OPTIMIZER_STEPS = [
  {
    number: 1,
    title: 'Define el escenario base y los supuestos',
    description:
      'Ingresa el salario mensual, el auxilio, el mes calendario a simular y el tamaño del equipo. También puedes usar las comparativas frecuentes (como L–S 6×8 vs. 6×7 o Tarde 14–21 vs. 12–19) y elegir si la empresa está exonerada del Art. 114-1 E.T. y su clase de ARL.',
  },
  {
    number: 2,
    title: 'Configura Escenario A (Base) y B (Propuesto)',
    description:
      'Elige patrones predefinidos, selecciona "Mi horario actual" para proyectar al mes lo que ya tienes en la Calculadora, o personaliza entrada, salida, almuerzo, jornada flexible y el día de descanso obligatorio pactado entre semana (CST Art. 179 Par. 1).',
  },
  {
    number: 3,
    title: 'Analiza el impacto y aplica en un clic',
    description:
      'Revisa la diferencia de costo total empresa (por empleado, equipo completo y proyección a 12 meses), el cambio en el neto del trabajador y las alertas de umbrales legales (incluido el umbral marginal de 3 SMMLV desde 2027). Cuando te convenza, pulsa "Aplicar Escenario B a la calculadora".',
  },
];

export const GLOSSARY_ITEMS = [
  {
    id: 'glossary-smmlv',
    term: 'SMMLV (Salario Mínimo Mensual Legal Vigente)',
    explanation:
      'Referencia legal anual usada en Colombia para definir el salario mínimo, el tope del auxilio de transporte (hasta 2 SMMLV), el Fondo de Solidaridad Pensional (desde 4 SMMLV) y la exoneración de aportes del empleador. La calculadora ajusta este valor automáticamente según el año (2015–2027).',
  },
  {
    id: 'glossary-mes-comercial',
    term: 'Mes comercial (30 días)',
    explanation:
      'En nómina colombiana todos los meses se liquidan como si tuvieran 30 días (incluyendo febrero y los meses de 31 días). Por eso el salario básico y el auxilio se prorratean en 7 (semanal), 10 (decadal), 15 (quincenal) o 30 días (mensual).',
  },
  {
    id: 'glossary-divisor-legal',
    term: 'Divisor legal (ej. 210 h/mes)',
    explanation:
      'Número por el cual se divide el salario mensual para obtener el valor de 1 hora ordinaria. Cambia con la reducción gradual de la jornada de la Ley 2101 de 2021 (por ejemplo, 220 h/mes en 2025–2026 y 210 h/mes desde el 15 de julio de 2026).',
  },
  {
    id: 'glossary-ibc',
    term: 'IBC (Ingreso Base de Cotización)',
    explanation:
      'Es la base salarial sobre la cual se calculan tus descuentos de salud, pensión y FSP (y los aportes del empleador). Incluye salario básico, horas extras, recargos y vacaciones/incapacidades según corresponda, pero NO incluye el auxilio de transporte.',
  },
  {
    id: 'glossary-fsp',
    term: 'FSP (Fondo de Solidaridad Pensional)',
    explanation:
      'Aporte adicional obligatorio a cargo del trabajador cuando su ingreso mensual (IBC proyectado) es igual o superior a 4 SMMLV. Va del 1% al 2% de forma progresiva según el rango salarial.',
  },
  {
    id: 'glossary-cotizante-51',
    term: 'Cotizante 51 y Planilla PILA',
    explanation:
      'Esquema para trabajadores por días que laboran menos de 30 días al mes, ganan menos de 1 SMMLV mensual y ya tienen salud en el Régimen Subsidiado (Sisbén) o como beneficiarios. Permite pagar Pensión y Caja de Compensación por semanas (1 a 4 semanas según días del mes) sin pagar Salud, SENA ni ICBF. La ARL siempre se liquida sobre 1 SMMLV completo.',
  },
  {
    id: 'glossary-compensatorio',
    term: 'Compensatorio habitual (Art. 181) vs. ocasional (Art. 180)',
    explanation:
      'Aplica cuando trabajas en domingo o festivo y además te otorgan un día de descanso compensatorio remunerado en otra fecha. Si el trabajo dominical es habitual (3 o más domingos al mes, Art. 181), se conserva el recargo dominical. Si es ocasional (1 o 2 al mes, Art. 180), el día compensatorio reemplaza el recargo en dinero.',
  },
  {
    id: 'glossary-provision-prestaciones',
    term: 'Provisión de prestaciones sociales',
    explanation:
      'Es el dinero que el empleador reserva cada periodo para pagar prima de servicios (8,33%), cesantías (8,33%), intereses a las cesantías (1%) y vacaciones (4,17%). No se descuenta de tu sueldo neto ni se suma a tu pago mensual inmediato: sirve para conocer el costo laboral real.',
  },
  {
    id: 'glossary-exoneracion',
    term: 'Exoneración Art. 114-1 E.T.',
    explanation:
      'Beneficio para empresas y personas naturales con 2 o más trabajadores que las exonera de pagar Salud empleador (8,5%), SENA (2%) e ICBF (3%) por empleados que ganen menos de 10 SMMLV hasta 2026. Desde 2027 (Ley de Rescate Económico), la exoneración aplica hasta 3 SMMLV con tarifas marginales sobre el exceso (15% salud, 3% SENA y 5% ICBF).',
  },
  {
    id: 'glossary-arl',
    term: 'ARL (Riesgo I–V)',
    explanation:
      'Aseguradora de Riesgos Laborales pagada 100% por el empleador. La tarifa varía entre 0,522% (Riesgo I: oficina/bajo riesgo) y 6,96% (Riesgo V: actividades de alto riesgo).',
  },
];

export const HELP_TIPS = {
  contractType: {
    title: '¿Tiempo completo o Trabajo por días?',
    body: 'Elige Tiempo completo si recibes un salario mensual fijo (aunque liquides semanal o quincenal). Elige Trabajo por días si te pagan solo por los días asistidos (ej. servicio doméstico o tiempo parcial con Cotizante 51).',
  },
  legalSummary: {
    title: 'Reglas legales automáticas',
    body: 'Estos 4 valores se ajustan solos según la fecha que elijas (2015–2027): divisor mensual (Ley 2101), horas ordinarias diarias, hora de inicio nocturno (Ley 2466: 19:00 desde dic 2025) y recargo dominical/festivo (90% jul 2026, 100% jul 2027).',
  },
  inputMode: {
    title: '¿Qué modo me conviene?',
    body: 'Usa Calendario diario para ingresar horarios por fecha y detectar festivos, nocturnas y extras automáticamente. Usa Totales del periodo si ya tienes las horas sumadas en tu desprendible.',
  },
  compensatorio: {
    title: 'Habitual vs. Ocasional',
    body: 'Ingresa las horas de domingo o festivo que se pagaron con día compensatorio libre. Habitual (Art. 181, ≥3 domingos/mes) conserva el recargo; Ocasional (Art. 180, 1–2 domingos/mes) reemplaza el recargo por el día libre.',
  },
  ibc: {
    title: '¿Qué es el IBC?',
    body: 'El Ingreso Base de Cotización suma tu salario, recargos y horas extras para calcular salud, pensión y FSP. El auxilio de transporte NO entra en esta base.',
  },
  benefitsVsPayslip: {
    title: 'No se descuenta de tu neto',
    body: 'Estas provisiones (prima, cesantías, intereses y vacaciones) son obligaciones que ahorra el empleador. No restan de tu pago ni se suman a este desprendible.',
  },
  exoneration: {
    title: 'Exoneración Art. 114-1 E.T.',
    body: 'Hasta 2026 exonera Salud (8,5%), SENA (2%) e ICBF (3%) si el trabajador gana menos de 10 SMMLV. Desde 2027 aplica hasta 3 SMMLV y sobre el exceso cobra tarifas marginales (15% / 3% / 5%). No aplica a personas naturales con menos de 2 empleados.',
  },
};

export function getSurchargeLiveLabel(formulaType, recargoDominicalPercent) {
  const dom = Number(recargoDominicalPercent) || 0;
  switch (formulaType) {
    case 'rn':
      return '+35%';
    case 'hed':
      return '125%';
    case 'hen':
      return '175%';
    case 'dd':
      return `${100 + dom}%`;
    case 'dn':
      return `${100 + dom + 35}%`;
    case 'hedd':
      return `${100 + dom + 25}%`;
    case 'hedn':
      return `${100 + dom + 75}%`;
    default:
      return '';
  }
}
