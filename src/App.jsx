import { useRef, useState } from 'react';
import {
  Calculator,
  ArrowDown,
  SlidersHorizontal,
  Info,
  CalendarDays,
  Clock,
  BookOpen,
  RotateCcw,
  X,
} from 'lucide-react';
import { formatCOP } from './lib/payroll.js';
import { getWeekdayRestOption } from './lib/optimizer.js';
import { HELP_TIPS } from './lib/guideContent.js';
import { GUIDED_EXAMPLES } from './lib/guideExamples.js';
import { usePayrollCalculator } from './hooks/usePayrollCalculator.js';
import SalaryConfig from './components/SalaryConfig.jsx';
import ShiftPresets from './components/ShiftPresets.jsx';
import DayScheduleTable from './components/DayScheduleTable.jsx';
import ManualHoursSection from './components/ManualHoursSection.jsx';
import NovedadesSection from './components/NovedadesSection.jsx';
import CompensatorioSection from './components/CompensatorioSection.jsx';
import PayslipCard from './components/PayslipCard.jsx';
import BenefitsAndCostCard from './components/BenefitsAndCostCard.jsx';
import ShiftOptimizer from './components/optimizer/ShiftOptimizer.jsx';
import PayrollFaqSection from './components/PayrollFaqSection.jsx';
import HelpTip from './components/ui/HelpTip.jsx';
import QuickStartBar from './components/guide/QuickStartBar.jsx';
import GuideDialog from './components/guide/GuideDialog.jsx';

const APP_TABS = [
  { id: 'calculator', label: 'Calculadora', shortLabel: 'Calculadora', icon: Calculator },
  {
    id: 'optimizer',
    label: 'Optimizador de turnos',
    shortLabel: 'Optimizador',
    icon: SlidersHorizontal,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('calculator');
  const [guideDialog, setGuideDialog] = useState({ open: false, section: null, nonce: 0 });
  const [optimizerPresetRequest, setOptimizerPresetRequest] = useState(null);
  const presetNonceRef = useRef(0);
  const tabRefs = useRef([]);
  const calc = usePayrollCalculator();

  function handleTabKeyDown(event) {
    const currentIndex = APP_TABS.findIndex((t) => t.id === activeTab);
    let nextIndex = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % APP_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + APP_TABS.length) % APP_TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = APP_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(APP_TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  }

  function scrollToTop() {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleCloseGuide() {
    setGuideDialog((prev) => (prev.open ? { ...prev, open: false } : prev));
  }

  function handleGoToTab(tabId) {
    handleCloseGuide();
    setActiveTab(tabId);
    scrollToTop();
  }

  function openGuideSection(sectionId = null) {
    setGuideDialog((prev) => ({
      open: true,
      section: sectionId,
      nonce: prev.nonce + 1,
    }));
  }

  function handleLoadGuideExample(example) {
    if (!example) return;
    handleCloseGuide();
    if (example.targetTab === 'optimizer') {
      presetNonceRef.current += 1;
      setOptimizerPresetRequest({
        id: example.id,
        patternA: example.patternA,
        patternB: example.patternB,
        nonce: presetNonceRef.current,
      });
      setActiveTab('optimizer');
      scrollToTop();
      return;
    }
    calc.handleLoadGuidedExample(example.id);
    setActiveTab('calculator');
    scrollToTop();
  }

  function handleApplyOptimizerScenario(scenarioB, targetYearMonth) {
    calc.handleApplyOptimizerScenario(scenarioB, targetYearMonth);
    setActiveTab('calculator');
    scrollToTop();
  }

  function handleScrollToPayslip() {
    const el = document.getElementById('payslip-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const activeRestDayOption = getWeekdayRestOption(calc.mandatoryRestDayOfWeek);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6">
          <div className="flex items-center justify-between gap-3 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-700 text-white flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                  Calculadora de Salario
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Colombia · Semanal, 10 días, quincenal y mensual · CST, Ley 2101 y Ley 2466
                </p>
              </div>
            </div>

            <button
              type="button"
              id="btn-header-guide"
              onClick={() => openGuideSection()}
              className="no-print shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            >
              <BookOpen className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Cómo usar</span>
              <span className="sm:hidden">Guía</span>
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Vistas de la calculadora"
            onKeyDown={handleTabKeyDown}
            className="flex items-center gap-1 -mb-px"
          >
            {APP_TABS.map((tab, index) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  className={`app-tab shrink-0 inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer rounded-t-lg focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-[-2px] ${
                    isSelected
                      ? 'text-sky-800'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="min-[400px]:hidden">{tab.shortLabel}</span>
                  <span className="hidden min-[400px]:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main
        className={`flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 ${
          activeTab === 'calculator' ? 'pb-24 lg:pb-8' : ''
        }`}
      >
        <div
          id="panel-calculator"
          role="tabpanel"
          aria-labelledby="tab-calculator"
          hidden={activeTab !== 'calculator'}
        >
          {calc.activeExampleMeta && (
            <div
              id="example-loaded-banner"
              role="status"
              className="no-print mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-950"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Info className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>
                  Ejemplo cargado: <strong>{calc.activeExampleMeta.title}</strong>
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {calc.canUndoExample && (
                  <button
                    type="button"
                    id="btn-undo-example"
                    onClick={calc.handleUndoGuidedExample}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 px-2.5 py-1.5 font-semibold text-emerald-900 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Deshacer y volver a mis datos</span>
                  </button>
                )}
                <button
                  type="button"
                  id="btn-dismiss-example-banner"
                  aria-label="Cerrar aviso de ejemplo"
                  onClick={calc.handleDismissExampleBanner}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Entendido</span>
                </button>
              </div>
            </div>
          )}

          <QuickStartBar
            onOpenGuide={() => openGuideSection()}
            onLoadQuickExample={() => handleLoadGuideExample(GUIDED_EXAMPLES[0])}
          />

          {calc.inputMode === 'daily' && calc.mandatoryRestDayOfWeek !== 0 && (
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-900">
              <span className="inline-flex items-center gap-2">
                <Info className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
                <span>
                  Descanso obligatorio pactado: <strong>{activeRestDayOption.label}</strong> (CST Art. 179 Par. 1). Los domingos se liquidan como día ordinario.
                </span>
              </span>
              <button
                type="button"
                onClick={calc.handleResetRestDayToSunday}
                className="font-semibold text-sky-800 underline hover:text-sky-950 cursor-pointer"
              >
                Volver a domingo
              </button>
            </div>
          )}

          <div className="print-layout-reset grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="no-print lg:col-span-7 space-y-6">
              <SalaryConfig
                periodType={calc.periodType}
                inputMode={calc.inputMode}
                contractType={calc.contractType}
                dailySalary={calc.dailySalary}
                includeProportionalSundayRest={calc.includeProportionalSundayRest}
                hasSubsidizedOrBeneficiaryHealth={calc.hasSubsidizedOrBeneficiaryHealth}
                monthlyWorkedDaysOverride={calc.monthlyWorkedDaysOverride}
                salaryMonth={calc.salaryMonth}
                auxilioTransporte={calc.auxilioTransporte}
                forceExtralegalAuxilio={calc.forceExtralegalAuxilio}
                startDate={calc.startDate}
                onContractTypeChange={calc.handleContractTypeChange}
                onDailySalaryChange={calc.setDailySalary}
                onIncludeProportionalSundayRestChange={calc.setIncludeProportionalSundayRest}
                onHasSubsidizedOrBeneficiaryHealthChange={calc.setHasSubsidizedOrBeneficiaryHealth}
                onMonthlyWorkedDaysOverrideChange={calc.setMonthlyWorkedDaysOverride}
                onPeriodTypeChange={calc.handlePeriodTypeChange}
                onSalaryChange={calc.setSalaryMonth}
                onAuxilioChange={calc.setAuxilioTransporte}
                onForceExtralegalAuxilioChange={calc.setForceExtralegalAuxilio}
                onStartDateChange={calc.handleStartDateChange}
                onApplySmmlv={calc.handleApplySmmlv}
                onQuickPeriod={calc.handleQuickPeriod}
                onStepPeriod={calc.handleStepPeriod}
                payroll={calc.payroll}
              />

              <fieldset className="border-0 p-0 m-0">
                <div className="flex items-center gap-1.5 mb-1.5 px-1">
                  <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500 p-0">
                    Modo de ingreso de horas
                  </legend>
                  <HelpTip label="Modo de ingreso de horas" title={HELP_TIPS.inputMode.title}>
                    {HELP_TIPS.inputMode.body}
                  </HelpTip>
                </div>
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5 border border-slate-200/80">
                  {[
                    {
                      key: 'daily',
                      label: 'Calendario diario',
                      detail: 'Turnos y horario por fecha',
                      icon: CalendarDays,
                    },
                    {
                      key: 'totals',
                      label: 'Totales del periodo',
                      detail: 'Horas acumuladas',
                      icon: Clock,
                    },
                  ].map((option) => {
                    const Icon = option.icon;
                    const isSelected = calc.inputMode === option.key;
                    const radioId = `input-mode-${option.key}`;
                    return (
                      <div key={option.key} className="relative">
                        <input
                          id={radioId}
                          type="radio"
                          name="inputMode"
                          value={option.key}
                          checked={isSelected}
                          onChange={() => calc.handleInputModeChange(option.key)}
                          className="peer sr-only"
                        />
                        <label
                          htmlFor={radioId}
                          className={`flex items-center justify-center sm:justify-start gap-2.5 rounded-xl px-3.5 py-2.5 cursor-pointer select-none transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-sky-700 peer-focus-visible:outline-offset-1 ${
                            isSelected
                              ? 'bg-white text-sky-900 shadow-xs border border-slate-200/80'
                              : 'text-slate-600 hover:text-slate-900 border border-transparent'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${isSelected ? 'text-sky-700' : 'text-slate-400'}`}
                            aria-hidden="true"
                          />
                          <span className="min-w-0 text-left">
                            <span className="block text-sm font-semibold leading-tight">
                              {option.label}
                            </span>
                            <span className="hidden sm:block text-[11px] font-normal text-slate-500 leading-tight mt-0.5">
                              {option.detail}
                            </span>
                          </span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </fieldset>

              {calc.inputMode === 'daily' ? (
                <>
                  <ShiftPresets
                    periodType={calc.periodType}
                    contractType={calc.contractType}
                    partTimeDaysPerWeek={calc.partTimeDaysPerWeek}
                    skipRestDays={calc.skipRestDays}
                    skipSaturdays={calc.skipSaturdays}
                    flexibleSchedule={calc.flexibleSchedule}
                    ordinaryHoursPerDay={calc.ordinaryHoursPerDay}
                    weeklyMaxHours={calc.payroll.horasSemanales}
                    activePreset={calc.activePreset}
                    onToggleSkipRestDays={calc.handleToggleSkipRestDays}
                    onToggleSkipSaturdays={calc.handleToggleSkipSaturdays}
                    onToggleFlexibleSchedule={calc.setFlexibleSchedule}
                    onApplyPreset={calc.handleApplyPreset}
                    onApplyPartTimePreset={calc.handleApplyPartTimePreset}
                    onClearAll={calc.handleClearAll}
                  />

                  <DayScheduleTable
                    periodType={calc.periodType}
                    contractType={calc.contractType}
                    skipSaturdays={calc.skipSaturdays}
                    novedades={calc.novedades}
                    days={calc.days}
                    dayBreakdowns={calc.payroll.dayBreakdowns}
                    onUpdateDay={calc.handleUpdateDay}
                    onCopyDayToWorked={calc.handleCopyDayToWorked}
                    onSwitchToPartTime={() =>
                      calc.handleContractTypeChange('por_dias', { preserveDays: true })
                    }
                    overtimeDailyExceeded={calc.payroll.overtimeDailyExceeded}
                    overtimeWeeklyExceeded={calc.payroll.overtimeWeeklyExceeded}
                    payroll={calc.payroll}
                  >
                    {calc.contractType !== 'por_dias' && (
                      <>
                        <NovedadesSection
                          novedades={calc.novedades}
                          onUpdateNovedad={calc.handleUpdateNovedad}
                          novedadesError={calc.payroll.novedadesError}
                          maxCommercialDays={calc.payroll.diasPeriodo}
                        />
                        <CompensatorioSection
                          periodType={calc.periodType}
                          compensatorio={calc.compensatorio}
                          compensatorioMode={calc.compensatorioMode}
                          onCompensatorioChange={calc.setCompensatorio}
                          onCompensatorioModeChange={calc.setCompensatorioMode}
                          totalHorasDominicales={calc.payroll.totalHorasDominicales}
                          compensatorioError={calc.payroll.compensatorioError}
                        />
                      </>
                    )}
                  </DayScheduleTable>
                </>
              ) : (
                <ManualHoursSection
                  periodType={calc.periodType}
                  contractType={calc.contractType}
                  manualWorkedDays={calc.manualWorkedDays}
                  onManualWorkedDaysChange={calc.setManualWorkedDays}
                  startDate={calc.startDate}
                  manualHours={calc.manualHours}
                  payroll={calc.payroll}
                  hasDailyExtraHours={calc.hasDailyExtraHours}
                  onUpdateManualHour={calc.handleUpdateManualHour}
                  onClearManualHours={calc.handleClearManualHours}
                  onImportDailyToManualHours={calc.handleImportDailyToManualHours}
                >
                  {calc.contractType !== 'por_dias' && (
                    <>
                      <NovedadesSection
                        novedades={calc.novedades}
                        onUpdateNovedad={calc.handleUpdateNovedad}
                        novedadesError={calc.payroll.novedadesError}
                        maxCommercialDays={calc.payroll.diasPeriodo}
                      />
                      <CompensatorioSection
                        periodType={calc.periodType}
                        compensatorio={calc.compensatorio}
                        compensatorioMode={calc.compensatorioMode}
                        onCompensatorioChange={calc.setCompensatorio}
                        onCompensatorioModeChange={calc.setCompensatorioMode}
                        totalHorasDominicales={calc.payroll.totalHorasDominicales}
                        compensatorioError={calc.payroll.compensatorioError}
                      />
                    </>
                  )}
                </ManualHoursSection>
              )}
            </div>

            <div className="print-layout-reset lg:col-span-5 lg:sticky lg:top-6">
              <PayslipCard
                payroll={calc.payroll}
                employerSummary={calc.employerSummary}
                startDate={calc.startDate}
                endDate={calc.endDate}
                days={calc.days}
                onGetShareUrl={calc.handleGetShareUrl}
              />
              <BenefitsAndCostCard
                payroll={calc.payroll}
                summary={calc.employerSummary}
                arlRiskClass={calc.arlRiskClass}
                onArlRiskClassChange={calc.setArlRiskClass}
                exonerated={calc.exonerated}
                onExoneratedChange={calc.setExonerated}
              />
            </div>
          </div>
        </div>

        <div
          id="panel-optimizer"
          role="tabpanel"
          aria-labelledby="tab-optimizer"
          hidden={activeTab !== 'optimizer'}
        >
          <ShiftOptimizer
            salaryMonth={calc.salaryMonth}
            auxilioTransporte={calc.auxilioTransporte}
            forceExtralegalAuxilio={calc.forceExtralegalAuxilio}
            onSalaryChange={calc.setSalaryMonth}
            onAuxilioChange={calc.setAuxilioTransporte}
            onForceExtralegalAuxilioChange={calc.setForceExtralegalAuxilio}
            startDate={calc.startDate}
            periodType={calc.periodType}
            days={calc.days}
            skipRestDays={calc.skipRestDays}
            skipSaturdays={calc.skipSaturdays}
            flexibleSchedule={calc.flexibleSchedule}
            mandatoryRestDayOfWeek={calc.mandatoryRestDayOfWeek}
            compensatorio={calc.compensatorio}
            compensatorioMode={calc.compensatorioMode}
            arlRiskClass={calc.arlRiskClass}
            onArlRiskClassChange={calc.setArlRiskClass}
            exonerated={calc.exonerated}
            onExoneratedChange={calc.setExonerated}
            onApplyScenarioB={handleApplyOptimizerScenario}
            presetRequest={optimizerPresetRequest}
            onOpenGuide={() => openGuideSection('guide-optimizer')}
          />
        </div>

        <PayrollFaqSection onOpenGuide={() => openGuideSection()} />
      </main>

      {activeTab === 'calculator' && (
        <div
          role="region"
          aria-label="Resumen rápido de neto a pagar"
          className="no-print lg:hidden fixed inset-x-0 bottom-0 z-30 bg-slate-900/95 backdrop-blur-sm text-white border-t border-slate-700/80 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-lg"
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Neto estimado
              </p>
              <p className="text-lg font-extrabold tabular-nums leading-tight truncate">
                {formatCOP(calc.payroll.salarioTotal)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleScrollToPayslip}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold px-3.5 py-2.5 transition-colors cursor-pointer"
            >
              <span>Ver desprendible</span>
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <footer
        className={`no-print border-t border-slate-200/80 bg-white mt-12 ${
          activeTab === 'calculator' ? 'pb-20 lg:pb-0' : ''
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            Cálculo estimado de carácter informativo. Incluye salud, pensión, fondo de solidaridad pensional, novedades y provisiones; no incluye retención en la fuente.
          </p>
          <a
            href="https://github.com/acamalvarez/calculadora-salario"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap"
          >
            Ver código en GitHub
          </a>
        </div>
      </footer>

      <GuideDialog
        open={guideDialog.open}
        initialSection={guideDialog.section}
        requestNonce={guideDialog.nonce}
        payroll={calc.payroll}
        onClose={handleCloseGuide}
        onLoadExample={handleLoadGuideExample}
        onGoToTab={handleGoToTab}
      />
    </div>
  );
}
