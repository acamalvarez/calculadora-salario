import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  LEGAL_VALUES_MAX_YEAR,
  LEGAL_VALUES_MIN_YEAR,
  PERIOD_META,
  PERIOD_TYPES,
  convertInputDate,
  formatCOP,
  formatHours,
  getInitialPeriodDate,
  getPeriodMonthlyFactor,
  normalizeContractType,
  normalizePeriodType,
} from '../lib/payroll.js';
import CurrencyInput from './ui/CurrencyInput.jsx';
import HelpTip from './ui/HelpTip.jsx';
import { HELP_TIPS } from '../lib/guideContent.js';

const CONTRACT_OPTIONS = [
  {
    key: 'tiempo_completo',
    label: 'Tiempo completo',
    detail: 'Salario mensual fijo',
  },
  {
    key: 'por_dias',
    label: 'Trabajo por días',
    detail: 'Tiempo parcial · Cotizante 51',
  },
];

function QuickChip({ id, active, onClick, children }) {
  return (
    <button
      type="button"
      id={id}
      aria-pressed={active}
      onClick={onClick}
      className={`flex-1 sm:flex-none text-xs font-medium rounded-xl px-3 py-2.5 transition-colors cursor-pointer border whitespace-nowrap ${
        active
          ? 'border-sky-300 bg-sky-50 text-sky-900'
          : 'border-transparent text-slate-700 bg-slate-100 hover:bg-slate-200/80'
      }`}
    >
      {children}
    </button>
  );
}

export default function SalaryConfig({
  periodType = 'quincenal',
  inputMode = 'daily',
  contractType = 'tiempo_completo',
  dailySalary = '',
  includeProportionalSundayRest = true,
  hasSubsidizedOrBeneficiaryHealth = true,
  monthlyWorkedDaysOverride = '',
  salaryMonth,
  auxilioTransporte,
  forceExtralegalAuxilio = false,
  startDate,
  onContractTypeChange,
  onDailySalaryChange,
  onIncludeProportionalSundayRestChange,
  onHasSubsidizedOrBeneficiaryHealthChange,
  onMonthlyWorkedDaysOverrideChange,
  onPeriodTypeChange,
  onSalaryChange,
  onAuxilioChange,
  onForceExtralegalAuxilioChange,
  onStartDateChange,
  onApplySmmlv,
  onQuickPeriod,
  onStepPeriod,
  onQuickQuincena,
  onStepQuincena,
  payroll,
}) {
  const safePeriodType = normalizePeriodType(periodType || payroll.periodType);
  const safeContractType = normalizeContractType(contractType || payroll.contractType);
  const isPartTime = safeContractType === 'por_dias';
  const periodMeta = PERIOD_META[safePeriodType];
  const diasPeriodo = payroll.diasPeriodo ?? payroll.diasQuincena ?? periodMeta.defaultCommercialDays;
  const parsedSalary = Number(salaryMonth) || 0;
  const parsedAuxilio = Number(auxilioTransporte) || 0;
  const smmlvRatio = payroll.smmlv > 0 && parsedSalary > 0 ? parsedSalary / payroll.smmlv : 0;
  const periodBaseEstimate = parsedSalary > 0 ? (parsedSalary / 30) * diasPeriodo : 0;
  const minDailyRounded = Math.round((payroll.minDailyLegal ?? payroll.smmlv / 30) || 0);
  const auxilioDailyEstimate = parsedAuxilio > 0 ? parsedAuxilio / 30 : 0;
  const periodMonthlyFactor = getPeriodMonthlyFactor(safePeriodType);

  const parsedStart = startDate ? convertInputDate(startDate) : new Date();
  const startDay = parsedStart.getDate();
  const isMonday = parsedStart.getDay() === 1;
  const currentWeekMonday = getInitialPeriodDate(new Date(), 'semanal');
  const currentMonthFirst = getInitialPeriodDate(new Date(), 'mensual');

  const handleQuick = onQuickPeriod || onQuickQuincena;
  const handleStep = onStepPeriod || onStepQuincena;

  return (
    <section
      aria-labelledby="config-heading"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <h2 id="config-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            1. Datos base y periodo
          </h2>
          <p className="text-sm text-slate-500">
            {isPartTime
              ? 'Ingresa el valor por día laborado y la frecuencia para liquidar pago y PILA mensual.'
              : periodMeta.choosePrompt}
          </p>
        </div>
        <button
          type="button"
          id="btn-use-smmlv"
          onClick={onApplySmmlv}
          className="text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
        >
          {isPartTime
            ? `Usar mínimo diario ${payroll.legalValuesYear}`
            : `Usar SMMLV ${payroll.legalValuesYear}`}
        </button>
      </div>

      {onContractTypeChange && (
        <fieldset className="border-0 p-0 m-0 mb-4">
          <div className="flex items-center gap-1.5 mb-1.5">
            <legend className="text-sm font-medium text-slate-700 p-0">
              Modalidad de contratación
            </legend>
            <HelpTip label="Modalidad de contratación" title={HELP_TIPS.contractType.title}>
              {HELP_TIPS.contractType.body}
            </HelpTip>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1.5 border border-slate-200/80">
            {CONTRACT_OPTIONS.map((option) => {
              const isSelected = safeContractType === option.key;
              const radioId = `contract-${option.key}`;
              return (
                <div key={option.key} className="relative">
                  <input
                    id={radioId}
                    type="radio"
                    name="contractType"
                    value={option.key}
                    checked={isSelected}
                    onChange={() => onContractTypeChange(option.key)}
                    className="peer sr-only"
                  />
                  <label
                    htmlFor={radioId}
                    className={`flex flex-col rounded-lg px-3 py-2 cursor-pointer select-none transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-sky-700 peer-focus-visible:outline-offset-1 ${
                      isSelected
                        ? 'bg-white text-sky-900 shadow-xs border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <span className="text-sm font-semibold leading-tight">{option.label}</span>
                    <span className="text-[11px] font-normal text-slate-500 leading-tight mt-0.5">
                      {option.detail}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>
      )}

      {isPartTime ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <CurrencyInput
              id="dailySalary"
              name="dailySalary"
              label="Salario diario pactado (COP/día)"
              labelEnd={
                <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
                  Mín. {formatCOP(minDailyRounded)}/día
                </span>
              }
              value={dailySalary}
              onChange={onDailySalaryChange}
              placeholder={minDailyRounded}
              size="md"
              enterKeyHint="next"
            />

            <CurrencyInput
              id="auxilioTransporte"
              name="auxilioTransporte"
              label="Auxilio de transporte mensual (COP)"
              labelEnd={
                auxilioDailyEstimate > 0 && !payroll.auxilioAutoDropped ? (
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
                    ≈ {formatCOP(auxilioDailyEstimate)}/día
                  </span>
                ) : null
              }
              value={auxilioTransporte}
              onChange={onAuxilioChange}
              placeholder={payroll.auxilioTransporteLegal}
              size="md"
              enterKeyHint="done"
            />
          </div>

          {payroll.belowMinDailyWage && (
            <div
              role="status"
              id="daily-salary-warning"
              className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
            >
              <p>
                Aviso: El valor diario ({formatCOP(payroll.dailySalary)}) está por debajo del mínimo legal ({formatCOP(minDailyRounded)}/día en {payroll.legalValuesYear}).
              </p>
              <button
                type="button"
                onClick={onApplySmmlv}
                className="shrink-0 font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200/80 border border-amber-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
              >
                Usar mínimo diario
              </button>
            </div>
          )}

          {parsedAuxilio > 0 && !payroll.exceedsTwoSmmlv && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                El auxilio se paga solo por los días efectivamente laborados (Decreto 1258 de 1959).
              </span>
              <button
                type="button"
                id="btn-auxilio-zero-part-time"
                onClick={() => onAuxilioChange('0')}
                className="font-semibold text-sky-700 hover:text-sky-900 underline cursor-pointer whitespace-nowrap"
              >
                Poner en $0 (interna / no aplica)
              </button>
            </div>
          )}

          <div className="space-y-2.5 rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <label
              htmlFor="includeProportionalSundayRest"
              className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer select-none"
            >
              <input
                id="includeProportionalSundayRest"
                name="includeProportionalSundayRest"
                type="checkbox"
                checked={includeProportionalSundayRest}
                onChange={(e) => onIncludeProportionalSundayRestChange?.(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
              />
              <span>
                Incluir descanso dominical proporcional{' '}
                <span className="text-xs text-slate-500">
                  (+1/6 por día ordinario laborado, CST Art. 173 num. 5)
                </span>
              </span>
            </label>

            <label
              htmlFor="hasSubsidizedOrBeneficiaryHealth"
              className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer select-none"
            >
              <input
                id="hasSubsidizedOrBeneficiaryHealth"
                name="hasSubsidizedOrBeneficiaryHealth"
                type="checkbox"
                checked={hasSubsidizedOrBeneficiaryHealth}
                onChange={(e) => onHasSubsidizedOrBeneficiaryHealthChange?.(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-sky-700 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
              />
              <span>
                Salud en Régimen Subsidiado (Sisbén) o beneficiario{' '}
                <span className="text-xs text-slate-500">
                  (habilita cotización por semanas · Cotizante 51)
                </span>
              </span>
            </label>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <CurrencyInput
            id="salaryMonth"
            name="salaryMonth"
            label="Salario básico mensual (COP)"
            labelEnd={
              smmlvRatio > 0 ? (
                <span className="text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap">
                  ≈ {smmlvRatio.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SMMLV
                </span>
              ) : null
            }
            value={salaryMonth}
            onChange={onSalaryChange}
            placeholder={payroll.smmlv}
            size="md"
            enterKeyHint="next"
          />

          <CurrencyInput
            id="auxilioTransporte"
            name="auxilioTransporte"
            label="Auxilio de transporte mensual (COP)"
            value={auxilioTransporte}
            onChange={onAuxilioChange}
            placeholder={payroll.auxilioTransporteLegal}
            size="md"
            enterKeyHint="done"
          />
        </div>
      )}

      {!isPartTime && payroll.belowMinMonthlyWage && (
        <div
          role="status"
          id="monthly-salary-warning"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
        >
          <p>
            Aviso: El salario mensual ({formatCOP(Number(salaryMonth) || 0)}) está por debajo del SMMLV vigente ({formatCOP(payroll.smmlv)} en {payroll.legalValuesYear}).
          </p>
          <button
            type="button"
            onClick={onApplySmmlv}
            className="shrink-0 font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200/80 border border-amber-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
          >
            Usar SMMLV {payroll.legalValuesYear}
          </button>
        </div>
      )}

      {payroll.exceedsTwoSmmlv && (
        <div
          role="status"
          id="auxilio-two-smmlv-banner"
          className={`mt-3 flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg px-3 py-2 border ${
            payroll.forceExtralegalAuxilio ?? forceExtralegalAuxilio
              ? 'text-sky-900 bg-sky-50 border-sky-200'
              : 'text-amber-800 bg-amber-50 border-amber-200'
          }`}
        >
          {payroll.forceExtralegalAuxilio ?? forceExtralegalAuxilio ? (
            <>
              <p>
                Incluyendo auxilio extralegal ({formatCOP(parsedAuxilio)}/mes) pese a superar 2 SMMLV ({formatCOP(2 * payroll.smmlv)} en {payroll.legalValuesYear}).
              </p>
              <button
                type="button"
                id="btn-apply-legal-auxilio-cap"
                onClick={() => onForceExtralegalAuxilioChange?.(false)}
                className="shrink-0 font-semibold text-sky-900 bg-white hover:bg-sky-100 border border-sky-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
              >
                Aplicar tope legal ($0)
              </button>
            </>
          ) : (
            <>
              <p>
                Auxilio aplicado en $0: supera el tope legal de 2 SMMLV ({formatCOP(2 * payroll.smmlv)} en {payroll.legalValuesYear}).
              </p>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {onForceExtralegalAuxilioChange && (
                  <button
                    type="button"
                    id="btn-keep-extralegal-auxilio"
                    onClick={() => onForceExtralegalAuxilioChange(true)}
                    className="font-semibold text-amber-900 bg-white hover:bg-amber-100 border border-amber-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
                  >
                    Incluir extralegal
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAuxilioChange('0')}
                  className="font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200/80 border border-amber-300/80 rounded-md px-2.5 py-1 transition-colors cursor-pointer"
                >
                  Limpiar campo
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-slate-100">
        {onPeriodTypeChange && (
          <fieldset className="border-0 p-0 m-0 mb-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
              <legend className="text-sm font-medium text-slate-700">
                Frecuencia de pago
              </legend>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                {isPartTime
                  ? `${payroll.workedDaysInPeriod} ${payroll.workedDaysInPeriod === 1 ? 'día laborado' : 'días laborados'}`
                  : `${diasPeriodo} días comerciales${periodBaseEstimate > 0 ? ` · base ${formatCOP(periodBaseEstimate)}` : ''}`}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200/80">
              {PERIOD_TYPES.map((typeKey) => {
                const meta = PERIOD_META[typeKey];
                const isSelected = safePeriodType === typeKey;
                const radioId = `period-${typeKey}`;
                return (
                  <div key={typeKey} className="relative">
                    <input
                      id={radioId}
                      type="radio"
                      name="periodType"
                      value={typeKey}
                      checked={isSelected}
                      onChange={() => onPeriodTypeChange(typeKey)}
                      className="peer sr-only"
                    />
                    <label
                      htmlFor={radioId}
                      className={`block text-center text-xs font-semibold rounded-lg px-2 py-2 cursor-pointer select-none transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-sky-700 peer-focus-visible:outline-offset-1 ${
                        isSelected
                          ? 'bg-white text-sky-900 shadow-xs border border-slate-200/80'
                          : 'text-slate-600 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      {meta.label}
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        )}

        {isPartTime && safePeriodType !== 'mensual' && onMonthlyWorkedDaysOverrideChange && (
          <div className="mb-3.5 rounded-xl bg-sky-50/70 border border-sky-200/80 p-3.5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex-1 min-w-[200px]">
                <label
                  htmlFor="monthlyWorkedDaysOverride"
                  className="block text-xs font-semibold text-sky-950 mb-1"
                >
                  Días trabajados al mes (para Planilla PILA)
                </label>
                <p id="monthly-pila-days-hint" className="text-[11px] text-sky-900/80 leading-snug">
                  {payroll.monthlyWorkedDaysIsOverride
                    ? `Valor manual activo. Proyección automática: ${payroll.workedDaysInPeriod} × ${periodMonthlyFactor} = ${payroll.monthlyWorkedDaysProjected} días/mes.`
                    : `Proyección automática: ${payroll.workedDaysInPeriod} ${payroll.workedDaysInPeriod === 1 ? 'día' : 'días'} × ${periodMonthlyFactor} = ${payroll.monthlyWorkedDaysProjected} días/mes (editable).`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="monthlyWorkedDaysOverride"
                  name="monthlyWorkedDaysOverride"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max="30"
                  step="1"
                  aria-describedby="monthly-pila-days-hint"
                  placeholder={String(payroll.monthlyWorkedDaysProjected)}
                  value={monthlyWorkedDaysOverride}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      onMonthlyWorkedDaysOverrideChange('');
                      return;
                    }
                    const clamped = Math.max(0, Math.min(30, Math.floor(Number(raw) || 0)));
                    onMonthlyWorkedDaysOverrideChange(String(clamped));
                  }}
                  className="w-20 rounded-xl border border-sky-300 bg-white px-3 py-2 text-base sm:text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none"
                />
                {payroll.monthlyWorkedDaysIsOverride && (
                  <button
                    type="button"
                    id="btn-reset-monthly-days"
                    onClick={() => onMonthlyWorkedDaysOverrideChange('')}
                    className="rounded-xl border border-sky-300 bg-white hover:bg-sky-100 px-2.5 py-2 text-xs font-semibold text-sky-900 transition-colors cursor-pointer"
                  >
                    Auto
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1">
            <label
              htmlFor="startDate"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              {periodMeta.startDateLabel}
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                id="btn-prev-period"
                aria-label={periodMeta.prevLabel}
                title={periodMeta.prevLabel}
                onClick={() => handleStep && handleStep(-1)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 p-2.5 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <input
                id="startDate"
                name="startDate"
                type="date"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="flex-1 min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 text-base sm:text-sm focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none transition"
              />
              <button
                type="button"
                id="btn-next-period"
                aria-label={periodMeta.nextLabel}
                title={periodMeta.nextLabel}
                onClick={() => handleStep && handleStep(1)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 p-2.5 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {handleQuick && (
            <div className="flex flex-wrap gap-2">
              {safePeriodType === 'quincenal' && (
                <>
                  <QuickChip
                    id="btn-first-quincena"
                    active={startDay === 1}
                    onClick={() => handleQuick(1)}
                  >
                    1.ª (1–15)
                  </QuickChip>
                  <QuickChip
                    id="btn-second-quincena"
                    active={startDay === 16}
                    onClick={() => handleQuick(16)}
                  >
                    2.ª (16–fin)
                  </QuickChip>
                </>
              )}

              {safePeriodType === 'decadal' && (
                <>
                  <QuickChip
                    id="btn-decadal-1"
                    active={startDay === 1}
                    onClick={() => handleQuick(1)}
                  >
                    1.ª (1–10)
                  </QuickChip>
                  <QuickChip
                    id="btn-decadal-2"
                    active={startDay === 11}
                    onClick={() => handleQuick(11)}
                  >
                    2.ª (11–20)
                  </QuickChip>
                  <QuickChip
                    id="btn-decadal-3"
                    active={startDay === 21}
                    onClick={() => handleQuick(21)}
                  >
                    3.ª (21–fin)
                  </QuickChip>
                </>
              )}

              {safePeriodType === 'semanal' && (
                <>
                  <QuickChip
                    id="btn-current-week"
                    active={startDate === currentWeekMonday}
                    onClick={() => handleQuick('current')}
                  >
                    Esta semana
                  </QuickChip>
                  {!isMonday && (
                    <QuickChip
                      id="btn-align-monday"
                      active={false}
                      onClick={() => handleQuick('align_monday')}
                    >
                      Alinear a lunes
                    </QuickChip>
                  )}
                </>
              )}

              {safePeriodType === 'mensual' && (
                <>
                  <QuickChip
                    id="btn-current-month"
                    active={startDate === currentMonthFirst}
                    onClick={() => handleQuick('current')}
                  >
                    Mes actual
                  </QuickChip>
                  {startDay > 1 && (
                    <QuickChip
                      id="btn-first-of-month"
                      active={false}
                      onClick={() => handleQuick('first_of_month')}
                    >
                      1.º del mes
                    </QuickChip>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {payroll.crossesYearBoundary && (
          <p
            id="cross-year-boundary-note"
            className="mt-3 text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2"
          >
            Este periodo cruza de año y se liquida con el SMMLV y topes legales vigentes al cierre ({payroll.legalValuesYear}).
          </p>
        )}

        {payroll.legalValuesClamped && (
          <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Nota: Para el año {payroll.requestedYear} no hay SMMLV oficial registrado en la tabla ({LEGAL_VALUES_MIN_YEAR}–{LEGAL_VALUES_MAX_YEAR}); se usa {payroll.legalValuesYear} como referencia para los topes legales.
          </p>
        )}

        <div className="mt-4 mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Reglas legales vigentes
          </span>
          <HelpTip label="Reglas legales vigentes" title={HELP_TIPS.legalSummary.title}>
            {HELP_TIPS.legalSummary.body}
          </HelpTip>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-2 rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-center">
          <div>
            <dt className="text-[11px] font-medium text-slate-500">Divisor legal</dt>
            <dd className="text-sm font-semibold text-slate-800 tabular-nums">
              {payroll.horasMensuales} h/mes
            </dd>
          </div>
          <div className="sm:border-l border-slate-200/80">
            {inputMode === 'totals' ? (
              <>
                <dt className="text-[11px] font-medium text-slate-500">Valor hora ordinaria</dt>
                <dd className="text-sm font-semibold text-slate-800 tabular-nums">
                  {formatCOP(payroll.salaryHour)}
                </dd>
              </>
            ) : (
              <>
                <dt className="text-[11px] font-medium text-slate-500">Jornada ordinaria</dt>
                <dd className="text-sm font-semibold text-slate-800 tabular-nums">
                  {payroll.flexibleSchedule
                    ? `≤ 9 h/día (${payroll.horasSemanales} h/sem)`
                    : `${formatHours(payroll.ordinaryHoursPerDay)} h/día (${payroll.workWeekDays === 5 ? 'L–V' : 'L–S'})`}
                </dd>
              </>
            )}
          </div>
          <div className="sm:border-l border-slate-200/80">
            <dt className="text-[11px] font-medium text-slate-500">Inicio nocturno</dt>
            <dd className="text-sm font-semibold text-slate-800 tabular-nums">
              {payroll.nightStartHour}:00
            </dd>
          </div>
          <div className="sm:border-l border-slate-200/80">
            <dt className="text-[11px] font-medium text-slate-500">Recargo dom/fest</dt>
            <dd className="text-sm font-semibold text-slate-800 tabular-nums">
              {payroll.recargoDominicalPercent}%
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
