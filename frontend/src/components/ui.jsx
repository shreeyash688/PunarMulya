import { forwardRef, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Inbox, LoaderCircle, Search } from 'lucide-react';
import { useTilt } from '../lib/motion';

/*
 * Buttons. One component for every button and button-styled link (pass `to`
 * for a link). The look lives in index.css (.pm-btn): 10px corners, 1.5px ink
 * border and a solid 2px shadow that lifts on hover and disappears on press.
 *
 * variant  primary | secondary | dark | highlight | danger
 * size     md (default) | lg
 * icon     a Lucide icon shown before the text
 * arrow    adds an arrow after the text, for forward actions
 * loading  shows a spinner and `loadingText` ("Saving…"), and blocks clicks
 * label    makes an icon-only square button; used as its accessible name and tooltip
 */
export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    icon: Icon,
    arrow = false,
    loading = false,
    loadingText = 'Saving…',
    label,
    to,
    type = 'button',
    className = '',
    disabled,
    children,
    ...props
  },
  ref,
) {
  const iconOnly = Boolean(label) && !children;
  const classes = [
    'pm-btn',
    `pm-btn--${variant}`,
    size === 'lg' && 'pm-btn--lg',
    iconOnly && 'pm-btn--icon',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const iconSize = size === 'lg' ? 20 : 18;
  const content = loading ? (
    <>
      <LoaderCircle size={iconSize} className="animate-spin" aria-hidden="true" />
      {iconOnly ? <span className="sr-only">{loadingText}</span> : loadingText}
    </>
  ) : (
    <>
      {Icon && <Icon size={iconSize} aria-hidden="true" />}
      {children}
      {arrow && <ArrowRight size={iconSize - 2} className="pm-btn__arrow" aria-hidden="true" />}
    </>
  );
  const a11y = iconOnly ? { 'aria-label': label, title: label } : {};

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...a11y} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...a11y}
      {...props}
    >
      {content}
    </button>
  );
});

/**
 * Segmented control (e.g. Scans / Handovers). Renders the group; each option is
 * a <button> the caller gives `className={segmentClass(selected)}`.
 */
export function segmentClass(selected) {
  return `pm-seg__item${selected ? ' pm-seg__item--on' : ''}`;
}

/**
 * Dashed outline that follows rounded corners. Put it inside an element with
 * the "fx-dash" class and a 2px transparent border; on laptop hover the dashes move.
 * `radius` is the element's outer corner radius in px.
 */
export function DashedOutline({ radius = 24, width = 2 }) {
  const r = radius - width / 2;
  return (
    <svg className="fx-dash__line" aria-hidden="true">
      <rect x={width / 2 - 1} y={width / 2 - 1} width="100%" height="100%" rx={r} ry={r} strokeWidth={width} />
    </svg>
  );
}

const cardBase = 'rounded-3xl border border-ink/8 bg-white';

export const Card = forwardRef(function Card({ as: Tag = 'div', className = '', padding = 'p-6 sm:p-8', ...props }, ref) {
  return <Tag ref={ref} className={`${cardBase} ${padding} ${className}`} {...props} />;
});

/** Wraps a card in a very slight 3D tilt toward the cursor (laptops with a mouse only). */
export function Tilt({ className = '', ...props }) {
  const ref = useRef(null);
  useTilt(ref);
  return <div ref={ref} className={`fx-tilt ${className}`} {...props} />;
}

/**
 * A card that is one link as a whole. On hover it lifts 2px and its border
 * darkens; on press it settles back. The lift is skipped under reduced motion.
 * Use it only when the entire card goes to one place (no buttons inside).
 */
export function LinkCard({ className = '', padding = 'p-6 sm:p-8', ...props }) {
  return (
    <Link
      className={`${cardBase} ${padding} block transition-[border-color,transform] duration-200 ease-out hover:border-ink/25 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 ${className}`}
      {...props}
    />
  );
}

const tagStyles = {
  completed: 'bg-sage text-forest',
  failed: 'bg-clay/10 text-clay',
  processing: 'bg-sand text-ink',
  pending: 'bg-sand text-ink',
  registered: 'bg-sand text-ink',
  collected: 'bg-sage text-forest',
  recycled: 'bg-sage text-forest',
};

export function StatusTag({ status }) {
  const style = tagStyles[status] ?? 'bg-sand text-ink';
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown';
  return <span className={`inline-block shrink-0 rounded-full px-3 py-0.5 text-sm ${style}`}>{label}</span>;
}

/** Small marker shown wherever the data on screen is not real. */
export function SampleBadge({ children = 'Sample data' }) {
  return <span className="inline-block rounded-full bg-sand px-3 py-0.5 text-sm text-ink">{children}</span>;
}

/** Sets the browser tab title, e.g. "Inventory – PunarMulya". */
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} – PunarMulya` : 'PunarMulya';
  }, [title]);
}

export function PageHeader({ title, description, actions, documentTitle }) {
  useDocumentTitle(documentTitle ?? title);
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
      <div className="min-w-0">
        <h1 tabIndex={-1} className="text-[2.25rem] leading-[1.1] tracking-[-0.02em] outline-none sm:text-[2.5rem]">
          {title}
        </h1>
        {description && <p className="mt-3 max-w-prose text-ink/80">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

/** Spinner that only appears if loading takes longer than 300 ms, so fast loads don't flash. */
export function LoadingState({ label = 'Loading' }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="flex min-h-24 items-center gap-3 py-10 text-ink/80">
      {visible ? (
        <>
          <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
          <span>{label}…</span>
        </>
      ) : (
        <span className="sr-only">{label}…</span>
      )}
    </div>
  );
}

/** `lively`: animated dashed border and floating icon on laptop hover (used for a first step). */
export function EmptyState({ title, message, action, icon: Icon = Inbox, lively = false }) {
  if (lively) {
    return (
      <div className="fx-dash rounded-3xl border-2 border-transparent px-6 py-12 text-center text-ink/30">
        <DashedOutline />
        <Icon size={28} className="fx-float mx-auto text-forest" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-medium text-ink">{title}</h2>
        {message && <p className="mx-auto mt-2 max-w-md text-ink/80">{message}</p>}
        {action && <div className="mt-6">{action}</div>}
      </div>
    );
  }
  return (
    <div className="rounded-3xl border border-dashed border-ink/25 px-6 py-12 text-center">
      <Icon size={28} className="mx-auto text-muted" aria-hidden="true" />
      <h2 className="mt-3 text-xl font-medium">{title}</h2>
      {message && <p className="mx-auto mt-2 max-w-md text-ink/80">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Shared look for text inputs, selects and textareas. Border is ink/50 (3.3:1 on white). */
export function fieldClass(error, extra = '') {
  return `block w-full rounded-2xl border bg-white px-4 py-2.5 text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest disabled:bg-ivory disabled:text-muted ${
    error ? 'border-clay' : 'border-ink/50'
  } ${extra}`;
}

/**
 * Moves focus to the first invalid field in a form after a failed submit.
 * Call it right after setting the error state.
 */
export function focusFirstError(form) {
  if (!form) return;
  requestAnimationFrame(() => {
    form.querySelector('[aria-invalid="true"], [data-error-focus="true"]')?.focus();
  });
}

/** Labelled input with hint and error text wired up for screen readers. */
export function TextField({ id, label, hint, error, className = '', ...inputProps }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className={fieldClass(error, 'mt-1.5')}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-clay">
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectField({ id, label, hint, error, options, placeholder = 'Choose…', className = '', ...selectProps }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className={fieldClass(error, 'mt-1.5')}
        {...selectProps}
      >
        {placeholder !== null && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const { value, label: text } = typeof option === 'string' ? { value: option, label: option } : option;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-clay">
          {error}
        </p>
      )}
    </div>
  );
}

/** Search box with a visible label, a leading icon, optional error text and an optional button beside it. */
export function SearchField({ id, label, error, hint, action, inputRef, className = '', ...inputProps }) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
      <div className="mt-1.5 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={id}
            type="search"
            aria-invalid={error ? true : undefined}
            aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
            className={fieldClass(error, 'pl-11')}
            {...inputProps}
          />
        </div>
        {action}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-clay">
          {error}
        </p>
      )}
    </div>
  );
}

/** Error banner at the top of a form. */
export function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl bg-clay/10 px-4 py-3 text-clay">
      <AlertCircle size={18} className="mt-1 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

export function FullPageMessage({ title, message, action }) {
  useDocumentTitle(title);
  return (
    <div className="pm-container grid min-h-screen place-items-center">
      <div className="max-w-md text-center">
        <h1 className="text-[2.25rem] leading-[1.1] tracking-[-0.02em]">{title}</h1>
        {message && <p className="mt-3 text-ink/80">{message}</p>}
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div role="alert" className="rounded-3xl border border-clay/30 bg-white px-6 py-6">
      <div className="flex items-start gap-3">
        <AlertCircle size={22} className="mt-0.5 shrink-0 text-clay" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-xl font-medium text-clay">{title}</h2>
          {message && <p className="mt-1 text-ink">{message}</p>}
          {onRetry && (
            <Button variant="secondary" className="mt-4" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
