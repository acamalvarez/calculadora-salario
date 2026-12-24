import { formatCOPInput, parseCOPInput } from '../../lib/payroll.js';

const SIZE_STYLES = {
  md: {
    labelWrap: 'mb-1.5',
    label: 'text-sm font-medium text-slate-700',
    prefix: 'left-3.5 text-sm text-slate-400',
    input: 'pl-7 pr-3.5 py-2.5 text-base sm:text-sm transition',
  },
  sm: {
    labelWrap: 'mb-1',
    label: 'text-xs font-semibold text-slate-700',
    prefix: 'left-3 text-xs font-semibold text-slate-400',
    input: 'pl-7 pr-3 py-2 text-sm font-semibold',
  },
};

export default function CurrencyInput({
  id,
  name,
  label,
  labelEnd = null,
  value,
  onChange,
  placeholder = '',
  size = 'md',
  enterKeyHint,
}) {
  const styles = SIZE_STYLES[size] || SIZE_STYLES.md;
  const formattedPlaceholder =
    placeholder !== '' && placeholder !== null && placeholder !== undefined
      ? formatCOPInput(placeholder)
      : undefined;

  return (
    <div>
      {labelEnd ? (
        <div className={`flex items-baseline justify-between gap-2 ${styles.labelWrap}`}>
          <label htmlFor={id} className={`block ${styles.label}`}>
            {label}
          </label>
          {labelEnd}
        </div>
      ) : (
        <label htmlFor={id} className={`block ${styles.label} ${styles.labelWrap}`}>
          {label}
        </label>
      )}
      <div className="relative">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 flex items-center ${styles.prefix}`}
        >
          $
        </span>
        <input
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={formatCOPInput(value)}
          onChange={(e) => onChange(parseCOPInput(e.target.value))}
          placeholder={formattedPlaceholder}
          className={`w-full rounded-xl border border-slate-300 bg-white text-slate-900 tabular-nums focus:border-sky-600 focus:ring-2 focus:ring-sky-600/20 focus:outline-none ${styles.input}`}
        />
      </div>
    </div>
  );
}
