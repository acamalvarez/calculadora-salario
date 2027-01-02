import { useMemo, useState } from 'react';
import {
  convertInputDate,
  getLegalValuesForDate,
  syncLegalWagesForYearChange,
} from '../../lib/payroll.js';
import {
  buildComparisonSummary,
  compareMonthlyScenarios,
  createScenarioFromPattern,
  getBenchmarkMonthOptions,
  normalizeYearMonth,
  simulateMonthlyPattern,
} from '../../lib/optimizer.js';
import { useClipboardFeedback } from '../../hooks/useClipboardFeedback.js';
import OptimizerAssumptions from './OptimizerAssumptions.jsx';
import ScenarioEditorCard from './ScenarioEditorCard.jsx';
import ComparisonResults from './ComparisonResults.jsx';

export default function ShiftOptimizer({
  salaryMonth,
  auxilioTransporte,
  forceExtralegalAuxilio = false,
  onSalaryChange,
  onAuxilioChange,
  onForceExtralegalAuxilioChange,
  startDate,
  periodType,
  days,
  skipRestDays,
  skipSaturdays,
  flexibleSchedule,
  mandatoryRestDayOfWeek,
  compensatorio = '0',
  compensatorioMode = 'habitual',
  arlRiskClass: controlledArlRiskClass,
  onArlRiskClassChange,
  exonerated: controlledExonerated,
  onExoneratedChange,
  onApplyScenarioB,
  presetRequest = null,
  onOpenGuide,
}) {
  const [yearMonth, setYearMonth] = useState(() => normalizeYearMonth(null, startDate || new Date()));
  const [headcount, setHeadcount] = useState('1');
  const [localArlRiskClass, setLocalArlRiskClass] = useState(1);
  const [localExonerated, setLocalExonerated] = useState(true);
  const [scenarioA, setScenarioA] = useState(() => createScenarioFromPattern('l_s_6x8_legacy'));
  const [scenarioB, setScenarioB] = useState(() => createScenarioFromPattern('l_s_6x7'));
  const [appliedPresetNonce, setAppliedPresetNonce] = useState(null);
  const { copied, copy: copyComparison } = useClipboardFeedback(2200);

  if (presetRequest && presetRequest.nonce !== appliedPresetNonce) {
    setAppliedPresetNonce(presetRequest.nonce);
    if (presetRequest.patternA) {
      setScenarioA(createScenarioFromPattern(presetRequest.patternA));
    }
    if (presetRequest.patternB) {
      setScenarioB(createScenarioFromPattern(presetRequest.patternB));
    }
  }

  const arlRiskClass =
    controlledArlRiskClass !== undefined ? controlledArlRiskClass : localArlRiskClass;
  const exonerated =
    controlledExonerated !== undefined ? controlledExonerated : localExonerated;
  const handleArlChange = onArlRiskClassChange || setLocalArlRiskClass;
  const handleExoneratedChange = onExoneratedChange || setLocalExonerated;

  const benchmarks = useMemo(() => getBenchmarkMonthOptions(new Date()), []);
  const monthLegal = useMemo(
    () => getLegalValuesForDate(convertInputDate(`${normalizeYearMonth(yearMonth)}-01`)),
    [yearMonth]
  );

  const numericSalary = parseFloat(salaryMonth) || 0;
  const numericAuxilio = parseFloat(auxilioTransporte) || 0;
  const numericHeadcount = Math.max(1, Math.min(500, Math.floor(Number(headcount) || 1)));
  const smmlvRatio = monthLegal.smmlv > 0 ? numericSalary / monthLegal.smmlv : 0;

  const currentContext = useMemo(
    () => ({
      days,
      periodType,
      startDate,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
      compensatorio,
      compensatorioMode,
    }),
    [
      days,
      periodType,
      startDate,
      skipRestDays,
      skipSaturdays,
      flexibleSchedule,
      mandatoryRestDayOfWeek,
      compensatorio,
      compensatorioMode,
    ]
  );

  const simA = useMemo(
    () =>
      simulateMonthlyPattern({
        yearMonth,
        salaryMonth: numericSalary,
        auxilioTransporteMonth: numericAuxilio,
        forceExtralegalAuxilio,
        scenario: scenarioA,
        currentContext,
        arlRiskClass,
        exonerated,
        headcount: numericHeadcount,
      }),
    [
      yearMonth,
      numericSalary,
      numericAuxilio,
      forceExtralegalAuxilio,
      scenarioA,
      currentContext,
      arlRiskClass,
      exonerated,
      numericHeadcount,
    ]
  );

  const simB = useMemo(
    () =>
      simulateMonthlyPattern({
        yearMonth,
        salaryMonth: numericSalary,
        auxilioTransporteMonth: numericAuxilio,
        forceExtralegalAuxilio,
        scenario: scenarioB,
        currentContext,
        arlRiskClass,
        exonerated,
        headcount: numericHeadcount,
      }),
    [
      yearMonth,
      numericSalary,
      numericAuxilio,
      forceExtralegalAuxilio,
      scenarioB,
      currentContext,
      arlRiskClass,
      exonerated,
      numericHeadcount,
    ]
  );

  const comparison = useMemo(() => compareMonthlyScenarios(simA, simB), [simA, simB]);

  function handleQuickComparison(preset) {
    setScenarioA(createScenarioFromPattern(preset.patternA));
    setScenarioB(createScenarioFromPattern(preset.patternB));
  }

  function handleSwapScenarios() {
    setScenarioA(scenarioB);
    setScenarioB(scenarioA);
  }

  function handleApplyMonthSmmlv() {
    onSalaryChange(String(monthLegal.smmlv));
    onAuxilioChange(String(monthLegal.auxilioTransporte));
  }

  function handleYearMonthChange(nextRawYearMonth) {
    const nextYm = normalizeYearMonth(nextRawYearMonth, yearMonth);
    const prevLegal = getLegalValuesForDate(
      convertInputDate(`${normalizeYearMonth(yearMonth)}-01`)
    );
    const nextLegal = getLegalValuesForDate(convertInputDate(`${nextYm}-01`));
    const synced = syncLegalWagesForYearChange({
      prevLegal,
      nextLegal,
      salaryMonth,
      auxilioTransporte,
      dailySalary: '',
    });
    setYearMonth(nextYm);
    if (synced.changed) {
      if (synced.salaryMonth !== salaryMonth) onSalaryChange(synced.salaryMonth);
      if (synced.auxilioTransporte !== auxilioTransporte) {
        onAuxilioChange(synced.auxilioTransporte);
      }
    }
  }

  function handleCopyComparison() {
    copyComparison(buildComparisonSummary(simA, simB, comparison));
  }

  return (
    <div className="space-y-6">
      <OptimizerAssumptions
        salaryMonth={salaryMonth}
        auxilioTransporte={auxilioTransporte}
        forceExtralegalAuxilio={forceExtralegalAuxilio}
        onSalaryChange={onSalaryChange}
        onAuxilioChange={onAuxilioChange}
        onForceExtralegalAuxilioChange={onForceExtralegalAuxilioChange}
        numericSalary={numericSalary}
        smmlvRatio={smmlvRatio}
        yearMonth={yearMonth}
        onYearMonthChange={handleYearMonthChange}
        headcount={headcount}
        numericHeadcount={numericHeadcount}
        onHeadcountChange={setHeadcount}
        onHeadcountBlur={setHeadcount}
        benchmarks={benchmarks}
        monthLegal={monthLegal}
        onApplyMonthSmmlv={handleApplyMonthSmmlv}
        exonerated={exonerated}
        onExoneratedChange={handleExoneratedChange}
        arlRiskClass={arlRiskClass}
        onArlRiskClassChange={handleArlChange}
        scenarioA={scenarioA}
        scenarioB={scenarioB}
        onQuickComparison={handleQuickComparison}
        onSwapScenarios={handleSwapScenarios}
        simA={simA}
        onOpenGuide={onOpenGuide}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ScenarioEditorCard
          slot="a"
          badgeText="Base"
          accentClass="bg-slate-100 text-slate-700"
          scenario={scenarioA}
          simulation={simA}
          exonerated={exonerated}
          onSelectPattern={(patternId) => setScenarioA(createScenarioFromPattern(patternId))}
          onChangeScenario={setScenarioA}
        />
        <ScenarioEditorCard
          slot="b"
          badgeText="Propuesto"
          accentClass="bg-sky-100 text-sky-800"
          scenario={scenarioB}
          simulation={simB}
          exonerated={exonerated}
          onSelectPattern={(patternId) => setScenarioB(createScenarioFromPattern(patternId))}
          onChangeScenario={setScenarioB}
        />
      </div>

      <ComparisonResults
        simA={simA}
        simB={simB}
        comparison={comparison}
        yearMonth={yearMonth}
        numericHeadcount={numericHeadcount}
        copied={copied}
        onCopyComparison={handleCopyComparison}
        canApplyScenarioB={scenarioB.patternId !== 'current'}
        onApplyScenarioB={() => onApplyScenarioB(scenarioB, yearMonth)}
      />
    </div>
  );
}
