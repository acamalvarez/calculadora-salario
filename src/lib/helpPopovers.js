let initialized = false;

/**
 * Registers progressive-enhancement fallback for toggletips using popover="hint".
 * In browsers that support native Popover but not the "hint" value (which falls back
 * to "manual"), switch toggletip popovers to "auto" in beforetoggle so click-opened
 * tips still light-dismiss on outside click and Escape.
 */
export function initHelpPopovers() {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  const probe = document.createElement('div');
  if (!('popover' in probe)) return;
  probe.setAttribute('popover', 'hint');
  if (probe.popover === 'hint') return;

  document.addEventListener(
    'beforetoggle',
    (event) => {
      const target = event.target;
      const newState = /** @type {ToggleEvent} */ (event).newState;
      if (
        newState === 'open' &&
        target instanceof HTMLElement &&
        target.getAttribute('popover') === 'hint' &&
        target.dataset.toggletip === 'true'
      ) {
        target.setAttribute('popover', 'auto');
      }
    },
    true
  );
}
