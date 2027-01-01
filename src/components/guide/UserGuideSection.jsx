import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calculator,
  CalendarDays,
  ChevronRight,
  Clock,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CALCULATOR_STEPS,
  GLOSSARY_ITEMS,
  INPUT_MODE_COMPARISON,
  OPTIMIZER_STEPS,
} from '../../lib/guideContent.js';
import { GUIDED_EXAMPLES } from '../../lib/guideExamples.js';
import SurchargeLegend from './SurchargeLegend.jsx';

const ANCHOR_LINKS = [
  { href: '#guide-examples', label: 'Ejemplos guiados' },
  { href: '#guide-steps', label: 'Paso a paso' },
  { href: '#guide-legend', label: 'Siglas y etiquetas' },
  { href: '#guide-glossary', label: 'Glosario' },
  { href: '#guide-optimizer', label: 'Optimizador' },
];

export default function UserGuideSection({
  payroll,
  onLoadExample,
  onGoToTab,
  embedded = false,
}) {
  const HeadingTag = embedded ? 'h2' : 'h3';
  const [openGlossaryIds, setOpenGlossaryIds] = useState(() => new Set());
  const allGlossaryOpen =
    GLOSSARY_ITEMS.length > 0 &&
    GLOSSARY_ITEMS.every((item) => openGlossaryIds.has(item.id));

  function handleToggleAllGlossary() {
    if (allGlossaryOpen) {
      setOpenGlossaryIds(new Set());
    } else {
      setOpenGlossaryIds(new Set(GLOSSARY_ITEMS.map((item) => item.id)));
    }
  }

  function handleGlossaryItemToggle(id, isOpen) {
    setOpenGlossaryIds((prev) => {
      if (prev.has(id) === isOpen) return prev;
      const next = new Set(prev);
      if (isOpen) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  return (
    <div className="no-print space-y-5">
      {embedded ? (
        <p className="text-sm text-slate-600">
          Aprende a configurar tu contrato, registrar turnos o totales, leer siglas y usar el optimizador. Puedes cargar cualquier ejemplo de abajo y deshacer en un clic para volver a tus datos.
        </p>
      ) : (
        /* Intro & Navigation Card */
        <section
          aria-labelledby="guide-intro-heading"
          className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/70 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="guide-intro-heading"
                  className="text-xl font-extrabold text-slate-900 tracking-tight"
                >
                  Cómo usar la Calculadora de Salario
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                  Aprende en pocos minutos a configurar tu contrato, registrar turnos o totales de horas, leer las siglas de recargos y aprovechar el optimizador de turnos. Si prefieres aprender viendo, carga cualquiera de los ejemplos de abajo (puedes deshacer y volver a tus datos en un clic).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onGoToTab('calculator')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
              >
                <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ir a la Calculadora</span>
              </button>
              <button
                type="button"
                onClick={() => onGoToTab('optimizer')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                <span>Ir al Optimizador</span>
              </button>
            </div>
          </div>

          <nav aria-label="Secciones de la guía" className="pt-3 border-t border-slate-100">
            <ul className="flex flex-wrap gap-2">
              {ANCHOR_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex items-center rounded-full bg-slate-100 hover:bg-sky-50 hover:text-sky-900 border border-slate-200/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      )}

      {/* Guided Examples */}
      <section
        id="guide-examples"
        aria-labelledby="guide-examples-heading"
        className="scroll-mt-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div>
          <HeadingTag id="guide-examples-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            Empieza con un ejemplo (1 clic)
          </HeadingTag>
          <p className="text-sm text-slate-500 mt-0.5">
            Elige el caso más parecido al tuyo para ver cómo se llenan los campos y cómo queda el desprendible. Tu configuración actual se guarda para que puedas deshacer cuando quieras.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {GUIDED_EXAMPLES.map((example) => (
            <article
              key={example.id}
              className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-sky-50 text-sky-900 border border-sky-200/80 px-2.5 py-0.5 text-[11px] font-semibold">
                    {example.badge}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 leading-snug">
                  {example.title}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {example.summary}
                </p>
                <ul className="flex flex-wrap gap-1.5 pt-1">
                  {example.highlights.map((chip) => (
                    <li
                      key={chip}
                      className="rounded-md bg-white border border-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {chip}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                id={`btn-example-${example.id}`}
                onClick={() => onLoadExample(example)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-300 bg-white hover:bg-sky-50 text-sky-900 text-xs font-semibold px-3 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
              >
                {example.targetTab === 'optimizer' ? (
                  <ArrowRight className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                )}
                <span>{example.ctaLabel}</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Step-by-step Walkthrough */}
      <section
        id="guide-steps"
        aria-labelledby="guide-steps-heading"
        className="scroll-mt-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-5"
      >
        <div>
          <HeadingTag id="guide-steps-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            Cómo usar la calculadora en 4 pasos
          </HeadingTag>
          <p className="text-sm text-slate-500 mt-0.5">
            El recorrido sigue el mismo orden en que aparecen las tarjetas en la pestaña Calculadora.
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {CALCULATOR_STEPS.map((step) => (
            <li
              key={step.number}
              className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 flex items-start gap-3"
            >
              <span className="w-7 h-7 rounded-full bg-sky-700 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                {step.number}
              </span>
              <div className="min-w-0 space-y-1.5">
                <p className="text-sm font-bold text-slate-900">{step.title}</p>
                <p className="text-xs leading-relaxed text-slate-600">{step.description}</p>
                <p className="text-xs leading-snug text-sky-900 bg-sky-50/80 border border-sky-200/70 rounded-lg px-2.5 py-2">
                  <strong>Tip:</strong> {step.tip}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200/80">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Comparación rápida: Calendario diario vs. Totales del periodo
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
            {INPUT_MODE_COMPARISON.map((mode) => {
              const Icon = mode.id === 'daily' ? CalendarDays : Clock;
              return (
                <div key={mode.id} className="p-4 space-y-2 text-xs">
                  <p className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Icon className="w-4 h-4 text-sky-700" aria-hidden="true" />
                    <span>{mode.label}</span>
                  </p>
                  <p className="text-slate-600">
                    <strong className="text-slate-800">Ideal para:</strong> {mode.bestFor}
                  </p>
                  <p className="text-slate-600">
                    <strong className="text-slate-800">Qué hace:</strong> {mode.autoCalculates}
                  </p>
                  <p className="text-slate-600">
                    <strong className="text-slate-800">Ventaja:</strong> {mode.keyAdvantage}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 flex items-start gap-3 text-xs text-amber-950"
        >
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">
              Confusión frecuente: ¿por qué desmarcar un día no descuenta salario en Tiempo completo?
            </p>
            <p className="leading-relaxed text-amber-900">
              En <strong>Tiempo completo</strong> tienes un salario fijo por mes comercial (30 días), así que desmarcar un día en el horario solo indica que no trabajaste ese turno (no hubo extras ni recargos). Si faltaste sin paga, estuviste incapacitado o saliste a vacaciones, regístralo en <strong>Novedades del periodo</strong> para que se descuenten los días de salario y auxilio de transporte. Si te pagan estrictamente por días asistidos, cambia la modalidad a <strong>Trabajo por días</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Surcharge Badge Legend */}
      <section
        id="guide-legend"
        aria-labelledby="guide-legend-heading"
        className="scroll-mt-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div>
          <HeadingTag id="guide-legend-heading" className="text-lg font-bold text-slate-900 tracking-tight">
            Significado de siglas y etiquetas
          </HeadingTag>
        </div>
        <SurchargeLegend payroll={payroll} />
      </section>

      {/* Glossary */}
      <section
        id="guide-glossary"
        aria-labelledby="guide-glossary-heading"
        className="scroll-mt-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <HeadingTag id="guide-glossary-heading" className="text-lg font-bold text-slate-900 tracking-tight">
              Glosario rápido de nómina
            </HeadingTag>
            <p className="text-sm text-slate-500 mt-0.5">
              Definiciones en lenguaje sencillo de los términos técnicos que aparecen en pantalla.
            </p>
          </div>
          <button
            type="button"
            id="btn-toggle-all-glossary"
            aria-expanded={allGlossaryOpen}
            onClick={handleToggleAllGlossary}
            className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          >
            {allGlossaryOpen ? 'Contraer todo' : 'Expandir todo'}
          </button>
        </div>

        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {GLOSSARY_ITEMS.map((item) => {
            const isOpen = openGlossaryIds.has(item.id);
            return (
              <details
                key={item.id}
                id={item.id}
                open={isOpen}
                onToggle={(e) => handleGlossaryItemToggle(item.id, e.currentTarget.open)}
                className="disclosure-card group py-3"
              >
                <summary className="list-none flex items-center gap-2 cursor-pointer select-none text-sm font-semibold text-slate-800 hover:text-sky-800 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2 rounded-lg py-0.5">
                  <ChevronRight
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-90' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.term}</span>
                </summary>
                <p className="mt-2 pl-6 text-sm leading-relaxed text-slate-600">
                  {item.explanation}
                </p>
              </details>
            );
          })}
        </div>
      </section>

      {/* Optimizer Guide */}
      <section
        id="guide-optimizer"
        aria-labelledby="guide-optimizer-heading"
        className="scroll-mt-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <HeadingTag id="guide-optimizer-heading" className="text-lg font-bold text-slate-900 tracking-tight">
              Cómo usar el Optimizador de turnos (What-If)
            </HeadingTag>
            <p className="text-sm text-slate-500 mt-0.5">
              Pensado para comparar dos esquemas de horario en un mes completo antes de implementarlos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onGoToTab('optimizer')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold px-3.5 py-2 transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Abrir Optimizador de turnos</span>
          </button>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {OPTIMIZER_STEPS.map((step) => (
            <li
              key={step.number}
              className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-2"
            >
              <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-extrabold flex items-center justify-center">
                {step.number}
              </span>
              <p className="text-sm font-bold text-slate-900">{step.title}</p>
              <p className="text-xs leading-relaxed text-slate-600">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
