import { useEffect, useRef } from 'react';
import { BookOpen, X } from 'lucide-react';
import UserGuideSection from './UserGuideSection.jsx';

const GUIDE_NAV_ITEMS = [
  { id: 'guide-examples', label: 'Ejemplos guiados' },
  { id: 'guide-steps', label: 'Paso a paso' },
  { id: 'guide-legend', label: 'Siglas y etiquetas' },
  { id: 'guide-glossary', label: 'Glosario' },
  { id: 'guide-optimizer', label: 'Optimizador' },
];

export default function GuideDialog({
  open,
  initialSection = null,
  requestNonce = 0,
  payroll,
  onClose,
  onLoadExample,
  onGoToTab,
}) {
  const dialogRef = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      const rafId = window.requestAnimationFrame(() => {
        if (initialSection) {
          const target = dialog.querySelector(`#${CSS.escape(initialSection)}`);
          if (target) {
            const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            target.scrollIntoView({
              behavior: prefersReduced ? 'auto' : 'smooth',
              block: 'start',
            });
            return;
          }
        }
        if (bodyRef.current) {
          bodyRef.current.scrollTop = 0;
        }
      });
      return () => window.cancelAnimationFrame(rafId);
    }

    if (dialog.open) {
      dialog.close();
    }
    return undefined;
  }, [open, initialSection, requestNonce]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    let pressedOutside = false;
    const isOutside = (event) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event) => {
      pressedOutside = dialog.open && isOutside(event);
    };

    const handlePointerUp = (event) => {
      if (pressedOutside && dialog.open && isOutside(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  function handleJumpToSection(sectionId) {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const target = dialog.querySelector(`#${CSS.escape(sectionId)}`);
    if (!target) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  const closedByProps = { closedby: 'any' };

  return (
    <dialog
      ref={dialogRef}
      id="guide-dialog"
      aria-labelledby="guide-dialog-title"
      {...closedByProps}
      className="no-print guide-dialog bg-white text-slate-900 border border-slate-200 shadow-2xl p-0 overflow-hidden"
    >
      <div className="shrink-0 border-b border-slate-200/80 bg-white px-4 sm:px-6 pt-4 pb-3 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/70 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
            <h1
              id="guide-dialog-title"
              className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight leading-tight"
            >
              Cómo usar la Calculadora de Salario
            </h1>
          </div>

          <form method="dialog" className="shrink-0">
            <button
              type="submit"
              id="btn-close-guide-dialog"
              aria-label="Cerrar guía"
              autoFocus
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 p-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <nav aria-label="Secciones de la guía">
          <ul className="flex flex-wrap gap-1.5">
            {GUIDE_NAV_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleJumpToSection(item.id)}
                  className="inline-flex items-center rounded-full bg-slate-100 hover:bg-sky-50 hover:text-sky-900 border border-slate-200/70 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div
        ref={bodyRef}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 bg-slate-50/70"
      >
        <UserGuideSection
          payroll={payroll}
          onLoadExample={onLoadExample}
          onGoToTab={onGoToTab}
          embedded
        />
      </div>
    </dialog>
  );
}
