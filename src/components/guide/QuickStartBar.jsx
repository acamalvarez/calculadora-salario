import { BookOpen, ChevronRight, Play } from 'lucide-react';

const QUICK_STEPS = [
  {
    number: '1',
    title: 'Salario y periodo',
    text: 'Elige modalidad, ingresa tu salario (o usa SMMLV) y selecciona las fechas.',
  },
  {
    number: '2',
    title: 'Calendario o Totales',
    text: 'Marca turnos día por día o escribe directamente horas extras acumuladas.',
  },
  {
    number: '3',
    title: 'Revisa tu neto',
    text: 'Consulta devengados, descuentos, prestaciones y comparte o imprime.',
  },
];

export default function QuickStartBar({ onOpenGuide, onLoadQuickExample }) {
  return (
    <details
      id="quick-start-bar"
      className="no-print disclosure-card mb-5 bg-white rounded-2xl border border-sky-200/80 shadow-xs overflow-hidden group"
    >
      <summary className="list-none flex items-center justify-between gap-3 px-4 py-3 cursor-pointer select-none hover:bg-sky-50/50 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-[-2px]">
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-sky-50 text-sky-700 border border-sky-200/70 flex items-center justify-center shrink-0">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold text-slate-800 truncate">
            ¿Primera vez aquí? Guía rápida en 3 pasos y ejemplos listos
          </span>
        </span>
        <ChevronRight
          className="w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 group-open:rotate-90"
          aria-hidden="true"
        />
      </summary>

      <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {QUICK_STEPS.map((step) => (
            <div
              key={step.number}
              className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 flex items-start gap-2.5"
            >
              <span className="w-6 h-6 rounded-full bg-sky-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {step.number}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900">{step.title}</p>
                <p className="text-xs text-slate-600 leading-snug mt-0.5">{step.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="btn-quick-open-guide"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold px-3.5 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ver guía completa y ejemplos</span>
          </button>
          <button
            type="button"
            id="btn-quick-office-example"
            onClick={onLoadQuickExample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          >
            <Play className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
            <span>Cargar ejemplo de oficina</span>
          </button>
        </div>
      </div>
    </details>
  );
}
