import { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';

function getSupportsPopover() {
  return (
    typeof HTMLElement !== 'undefined' &&
    Object.hasOwn(HTMLElement.prototype, 'popover')
  );
}

function getSupportsInterestFor() {
  return (
    typeof HTMLButtonElement !== 'undefined' &&
    'interestForElement' in HTMLButtonElement.prototype
  );
}

export default function HelpTip({
  label,
  title,
  children,
  className = '',
  iconClassName = 'w-3.5 h-3.5',
}) {
  const rawId = useId();
  const popoverId = `help-tip-${rawId.replace(/:/g, '')}`;
  const containerRef = useRef(null);
  const popoverRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  const supportsPopover = getSupportsPopover();
  const supportsInterestFor = getSupportsInterestFor();

  useEffect(() => {
    if (!supportsPopover) return undefined;
    const node = popoverRef.current;
    if (!node) return undefined;

    const handleToggle = (event) => {
      const nextOpen = /** @type {ToggleEvent} */ (event).newState === 'open';
      setIsOpen(nextOpen);
    };

    node.addEventListener('toggle', handleToggle);
    return () => {
      node.removeEventListener('toggle', handleToggle);
    };
  }, [supportsPopover]);

  useEffect(() => {
    if (supportsPopover || !isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [supportsPopover, isOpen]);

  const triggerClassName = `no-print help-tip-trigger inline-flex items-center justify-center rounded-full p-0.5 text-slate-400 hover:text-sky-700 hover:bg-sky-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-700 focus-visible:outline-offset-2 ${className}`;

  if (supportsPopover) {
    const extraAttrs = supportsInterestFor ? { interestfor: popoverId } : {};
    return (
      <span className="no-print inline-flex items-center align-middle">
        <button
          type="button"
          aria-label={`Más información sobre ${label}`}
          aria-expanded={isOpen}
          popoverTarget={popoverId}
          popoverTargetAction={supportsInterestFor ? 'show' : 'toggle'}
          {...extraAttrs}
          className={triggerClassName}
        >
          <HelpCircle className={iconClassName} aria-hidden="true" />
        </button>
        <div
          ref={popoverRef}
          id={popoverId}
          popover="hint"
          data-toggletip="true"
          role="tooltip"
          className="no-print help-tip-popover"
        >
          {title && (
            <p className="font-semibold text-slate-900 mb-1 normal-case tracking-normal">
              {title}
            </p>
          )}
          <div className="normal-case tracking-normal font-normal text-slate-600">
            {children}
          </div>
        </div>
      </span>
    );
  }

  return (
    <span ref={containerRef} className="no-print relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={`Más información sobre ${label}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={triggerClassName}
      >
        <HelpCircle className={iconClassName} aria-hidden="true" />
      </button>
      {isOpen && (
        <div
          id={popoverId}
          role="tooltip"
          className="no-print help-tip-popover help-tip-popover-fallback"
        >
          {title && (
            <p className="font-semibold text-slate-900 mb-1 normal-case tracking-normal">
              {title}
            </p>
          )}
          <div className="normal-case tracking-normal font-normal text-slate-600">
            {children}
          </div>
        </div>
      )}
    </span>
  );
}
