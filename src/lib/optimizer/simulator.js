import { calculatePayroll } from '../payroll/calculator.js';
import { calculateBenefitsAndEmployerCost } from '../payroll/employerCost.js';
import { formatCOP, formatPercent } from '../payroll/formatting.js';
import { getLegalValuesForDate } from '../payroll/legalRules.js';
import { createScenarioFromPattern } from './patterns.js';
import { buildScenarioDays, normalizeYearMonth } from './scenarioBuilder.js';
import { describeScenarioSchedule } from './summary.js';

export const COMPARISON_INSIGHT_RULES = [
  {
    id: 'marginal_2027',
    evaluate(simA, simB, flags) {
      if (flags.avoids2027MarginalTax) {
        return {
          type: 'positive',
          code: 'avoids_2027_marginal',
          text: `El Escenario B mantiene el IBC en ≤ 3 SMMLV y evita el aporte marginal 2027 del 23% (15% salud + 3% SENA + 5% ICBF sobre ${formatCOP(simA.employerExcessIbc)} de exceso).`,
        };
      }
      if (flags.triggers2027MarginalTax) {
        return {
          type: 'warning',
          code: 'triggers_2027_marginal',
          text: `El Escenario B supera 3 SMMLV de IBC y activa el aporte marginal 2027 del 23% sobre ${formatCOP(simB.employerExcessIbc)} de exceso.`,
        };
      }
      return null;
    },
  },
  {
    id: 'health_2027_bracket',
    evaluate(simA, simB, flags) {
      if (flags.avoidsHealthBracketJump) {
        return {
          type: 'positive',
          code: 'avoids_health_jump',
          text: `La salud del empleado baja de ${formatPercent(simA.saludRate)} a ${formatPercent(simB.saludRate)} (tarifa progresiva 2027).`,
        };
      }
      if (flags.triggersHealthBracketJump) {
        return {
          type: 'warning',
          code: 'triggers_health_jump',
          text: `La salud del empleado sube de ${formatPercent(simA.saludRate)} a ${formatPercent(simB.saludRate)} sobre todo el IBC (tarifa progresiva 2027).`,
        };
      }
      return null;
    },
  },
  {
    id: 'fsp_threshold',
    evaluate(_simA, _simB, flags) {
      if (flags.avoidsFsp) {
        return {
          type: 'positive',
          code: 'avoids_fsp',
          text: 'El Escenario B evita cruzar el umbral de 4 SMMLV del Fondo de Solidaridad Pensional (1%).',
        };
      }
      if (flags.triggersFsp) {
        return {
          type: 'warning',
          code: 'triggers_fsp',
          text: 'El Escenario B cruza 4 SMMLV y activa el descuento del Fondo de Solidaridad Pensional.',
        };
      }
      return null;
    },
  },
  {
    id: 'overtime_cap',
    evaluate(_simA, _simB, flags) {
      if (flags.resolvesOvertimeCap) {
        return {
          type: 'positive',
          code: 'resolves_overtime_cap',
          text: 'El Escenario B elimina el exceso sobre el tope legal de horas extras (2 h/día · 12 h/sem, CST Art. 161).',
        };
      }
      if (flags.triggersOvertimeCap) {
        return {
          type: 'warning',
          code: 'triggers_overtime_cap',
          text: 'El Escenario B excede el tope legal de horas extras (2 h/día o 12 h/sem, CST Art. 161).',
        };
      }
      return null;
    },
  },
];

/**
 * @param {Object} params
 * @param {string} params.yearMonth
 * @param {number} params.salaryMonth
 * @param {number} params.auxilioTransporteMonth
 * @param {boolean} [params.forceExtralegalAuxilio]
 * @param {string | import('../types.js').ScenarioConfig} params.scenario
 * @param {Object | null} [params.currentContext]
 * @param {number} [params.arlRiskClass]
 * @param {boolean} [params.exonerated]
 * @param {number} [params.headcount]
 * @returns {import('../types.js').SimulationResult}
 */
export function simulateMonthlyPattern({
  yearMonth,
  salaryMonth,
  auxilioTransporteMonth,
  forceExtralegalAuxilio = false,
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
    forceExtralegalAuxilio,
    days: built.days,
    periodType: 'mensual',
    compensatorio: built.compensatorio ?? 0,
    compensatorioMode: built.compensatorioMode || 'habitual',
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
  const surchargesAndOvertime = payroll.pagoHoras - (payroll.valorHorasCompensatorio || 0);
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

  const flags = {
    avoids2027MarginalTax:
      simA.exonerationMode === 'marginal_2027' && simB.exonerationMode === 'full',
    triggers2027MarginalTax:
      simA.exonerationMode === 'full' && simB.exonerationMode === 'marginal_2027',
    avoidsHealthBracketJump: simA.is2027HealthReform && simB.saludRate < simA.saludRate,
    triggersHealthBracketJump: simA.is2027HealthReform && simB.saludRate > simA.saludRate,
    avoidsFsp: simA.fspRate > 0 && simB.fspRate < simA.fspRate,
    triggersFsp: simB.fspRate > simA.fspRate,
    resolvesOvertimeCap: simA.hasOvertimeCapWarning && !simB.hasOvertimeCapWarning,
    triggersOvertimeCap: !simA.hasOvertimeCapWarning && simB.hasOvertimeCapWarning,
  };

  const insights = COMPARISON_INSIGHT_RULES.map((rule) => rule.evaluate(simA, simB, flags)).filter(
    Boolean
  );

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
    ...flags,
    insights,
  };
}

export function getBenchmarkMonthOptions(today = new Date()) {
  const currentYm = normalizeYearMonth(null, today);
  const currentLegal = getLegalValuesForDate(today);
  const legal2027 = getLegalValuesForDate(2027);
  const milestones = [
    {
      id: 'jan_2027',
      label: 'Ene 2027 · Reforma salud',
      shortTag: 'Reforma salud',
      yearMonth: '2027-01',
      year: 2027,
      smmlv: legal2027.smmlv,
      auxilioTransporte: legal2027.auxilioTransporte,
    },
    {
      id: 'jul_2027',
      label: 'Jul 2027 · Dominical 100%',
      shortTag: 'Dominical 100%',
      yearMonth: '2027-07',
      year: 2027,
      smmlv: legal2027.smmlv,
      auxilioTransporte: legal2027.auxilioTransporte,
    },
  ];

  const matchingMilestone = milestones.find((m) => m.yearMonth === currentYm);
  const todayOption = {
    id: 'today',
    label: matchingMilestone
      ? `Mes actual (${currentYm}) · ${matchingMilestone.shortTag}`
      : `Mes actual (${currentYm})`,
    yearMonth: currentYm,
    year: currentLegal.year,
    smmlv: currentLegal.smmlv,
    auxilioTransporte: currentLegal.auxilioTransporte,
  };

  const options = [todayOption];
  const seen = new Set([currentYm]);
  for (const { shortTag: _shortTag, ...milestone } of milestones) {
    if (seen.has(milestone.yearMonth)) continue;
    seen.add(milestone.yearMonth);
    options.push(milestone);
  }
  return options;
}
