import { useState } from 'react';
import { ChevronRight, BookOpen, Scale } from 'lucide-react';

export const PAYROLL_FAQ_ITEMS = [
  {
    id: 'faq-divisor-210',
    question: '¿Cómo se calcula el valor de la hora ordinaria con la jornada de 42 horas (Ley 2101 de 2021)?',
    answer:
      'El valor de la hora ordinaria se obtiene dividiendo el salario básico mensual entre el divisor legal vigente según la fecha del periodo. Desde el 15 de julio de 2026 la jornada máxima en Colombia bajó a 42 horas semanales y el divisor pasó a 210 horas/mes (antes fue 220 en 2025–2026, 230 en 2024–2025, 235 en 2023–2024 y 240 hasta julio de 2023).',
  },
  {
    id: 'faq-recargo-nocturno',
    question: '¿Desde qué hora aplica el recargo nocturno en Colombia con la Ley 2466 de 2025?',
    answer:
      'A partir del 25 de diciembre de 2025, la jornada nocturna inicia a las 7:00 p. m. (19:00) y termina a las 6:00 a. m. (06:00), con un recargo del 35% sobre la hora ordinaria. Para fechas anteriores, la calculadora aplica automáticamente las reglas históricas: desde las 9:00 p. m. (Ley 1846 de 2017) o desde las 10:00 p. m. (Ley 789 de 2002).',
  },
  {
    id: 'faq-recargo-dominical',
    question: '¿Cuánto es el recargo dominical y festivo en 2026 y 2027?',
    answer:
      'Según la Ley 2466 de 2025 (Art. 14), el recargo por trabajo en domingo o festivo sube de forma gradual: 80% desde julio de 2025, 90% desde julio de 2026 y 100% a partir del 1 de julio de 2027. La calculadora incluye los 19 festivos oficiales de Colombia desde 2026 (Ley 2578 de 2026) y permite pactar otro día de descanso obligatorio entre semana (CST Art. 179 Par. 1).',
  },
  {
    id: 'faq-horas-extras',
    question: '¿Qué porcentajes aplican a las horas extras diurnas, nocturnas y dominicales?',
    answer:
      'La hora extra diurna se paga al 125% (+25%), la extra nocturna al 175% (+75%) y el recargo nocturno ordinario suma un 35%. En domingos y festivos, la hora diurna suma el recargo dominical vigente (90% en 2026-II o 100% desde julio de 2027), más 25% si es extra diurna o 75% si es extra nocturna. El tope legal de extras es de 2 horas diarias y 12 semanales (CST Art. 161).',
  },
  {
    id: 'faq-salud-2027',
    question: '¿Cómo funcionan los aportes a salud y la exoneración del Art. 114-1 E.T. en 2027?',
    answer:
      'Hasta 2026 el empleado aporta 4% de salud y 4% de pensión (más 1% a 2% de Fondo de Solidaridad Pensional desde 4 SMMLV). Desde enero de 2027, la tarifa de salud del empleado es progresiva sobre todo el IBC (4% hasta 3 SMMLV, 4,5% >3–4, 5,5% >4–10, 6% >10–20 y 6,5% >20–25 SMMLV) y la exoneración patronal del Art. 114-1 E.T. aplica hasta 3 SMMLV con aportes marginales del 15% salud, 3% SENA y 5% ICBF sobre el exceso.',
  },
  {
    id: 'faq-auxilio-transporte',
    question: '¿Quién tiene derecho al auxilio de transporte y cómo se liquida por periodo?',
    answer:
      'Aplica para trabajadores que devengan hasta 2 SMMLV ($249.095 mensuales en 2026 y $294.254 en 2027). En nómina colombiana el mes comercial es de 30 días, por lo que tanto el salario básico como el auxilio se prorratean en 7 (semanal), 10 (decadal), 15 (quincenal) o 30 días (mensual), descontando días de ausencias, incapacidades o vacaciones.',
  },
  {
    id: 'faq-trabajo-por-dias',
    question: '¿Cómo se liquida el salario y la seguridad social por días (servicio doméstico / tiempo parcial)?',
    answer:
      'Cuando se trabaja menos de 30 días al mes y se devenga menos de 1 SMMLV mensual (con salud en el Régimen Subsidiado/Sisbén o como beneficiario), el salario se calcula por los días laborados (mínimo SMMLV ÷ 30) más descanso dominical proporcional (+1/6 por día ordinario, CST Art. 173 num. 5) y auxilio de transporte solo por los días asistidos. La seguridad social se liquida mensualmente en PILA como Cotizante 51 (Decreto 1072/2015 y Ley 2466/2025): Pensión (4% trabajador / 12% empleador) y Caja de Compensación (4% empleador) sobre 1, 2, 3 o 4 semanas según los días del mes (1–7: 1/4 SMMLV, 8–14: 2/4, 15–21: 3/4, 22–29: 1 SMMLV), Salud $0, SENA/ICBF $0 y ARL siempre sobre 1 SMMLV completo.',
  },
  {
    id: 'faq-privacidad',
    question: '¿Esta calculadora guarda o envía mi información salarial a un servidor?',
    answer:
      'No. La aplicación es 100% privada y funciona completamente en tu navegador sin servidores ni registro. Tus ajustes se guardan únicamente en el almacenamiento local de tu dispositivo y solo se comparten si generas manualmente un enlace.',
  },
];

export default function PayrollFaqSection({ onOpenGuide }) {
  const [openIds, setOpenIds] = useState(() => new Set());
  const allOpen =
    PAYROLL_FAQ_ITEMS.length > 0 &&
    PAYROLL_FAQ_ITEMS.every((item) => openIds.has(item.id));

  function handleToggleAll() {
    if (allOpen) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(PAYROLL_FAQ_ITEMS.map((item) => item.id)));
    }
  }

  function handleItemToggle(id, isOpen) {
    setOpenIds((prev) => {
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
    <section
      aria-labelledby="faq-heading"
      className="no-print mt-10 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/70 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 id="faq-heading" className="text-lg font-bold text-slate-900 tracking-tight">
              Preguntas frecuentes sobre normas laborales en Colombia
            </h2>
            <p className="text-sm text-slate-500">
              Referencia legal (2015–2027) detrás de los cálculos. ¿Buscas aprender a usar la app? Consulta la pestaña <strong className="text-slate-700">Cómo usar</strong>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenGuide && (
            <button
              type="button"
              id="btn-faq-open-guide"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ver guía paso a paso (Cómo usar)</span>
            </button>
          )}
          <button
            type="button"
            id="btn-toggle-all-faq"
            aria-expanded={allOpen}
            onClick={handleToggleAll}
            className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
          >
            {allOpen ? 'Contraer todo' : 'Expandir todo'}
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100 border-t border-slate-100">
        {PAYROLL_FAQ_ITEMS.map((item) => {
          const isOpen = openIds.has(item.id);
          return (
            <details
              key={item.id}
              id={item.id}
              open={isOpen}
              onToggle={(e) => handleItemToggle(item.id, e.currentTarget.open)}
              className="disclosure-card group py-3"
            >
              <summary className="list-none flex items-center gap-2 cursor-pointer select-none text-sm font-semibold text-slate-800 hover:text-sky-800 transition-colors focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2 rounded-lg py-0.5">
                <ChevronRight
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-90' : ''
                  }`}
                  aria-hidden="true"
                />
                <span>{item.question}</span>
              </summary>
              <p className="mt-2 pl-6 text-sm leading-relaxed text-slate-600">{item.answer}</p>
            </details>
          );
        })}
      </div>
    </section>
  );
}
