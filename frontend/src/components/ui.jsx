import { Link } from 'react-router-dom';
import { AlertCircle, Inbox, LoaderCircle } from 'lucide-react';

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-base font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60';

const buttonVariants = {
  primary: 'bg-forest text-white hover:bg-ink',
  secondary: 'bg-white text-ink ring-1 ring-ink/15 hover:ring-ink/40',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-clay text-white hover:bg-ink',
  dangerGhost: 'text-clay hover:bg-clay/10',
  onDark: 'bg-white text-ink hover:bg-sage',
  ghostOnDark: 'text-white hover:bg-white/10',
};

export function buttonClass(variant = 'primary', extra = '') {
  return `${buttonBase} ${buttonVariants[variant]} ${extra}`;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ variant = 'primary', className = '', ...props }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

export function Card({ as: Tag = 'div', className = '', ...props }) {
  return <Tag className={`rounded-3xl bg-white p-5 sm:p-6 ${className}`} {...props} />;
}

const tagStyles = {
  completed: 'bg-sage text-forest',
  failed: 'bg-clay/10 text-clay',
  processing: 'bg-mustard/40 text-ink',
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
  return (
    <span className="inline-block rounded-full bg-ink px-3 py-0.5 text-sm text-white">{children}</span>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
      <div className="min-w-0">
        <h1 className="text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading' }) {
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-muted">
      <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-ink/20 px-6 py-10 text-center">
      <Inbox size={28} className="mx-auto text-muted" aria-hidden="true" />
      <h2 className="mt-3 text-xl font-medium">{title}</h2>
      {message && <p className="mx-auto mt-1 max-w-md text-muted">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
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
        className={`mt-1.5 block w-full rounded-2xl border bg-white px-4 py-2.5 text-base text-ink placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest disabled:bg-ivory disabled:text-muted ${
          error ? 'border-clay' : 'border-ink/20'
        }`}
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
        className={`mt-1.5 block w-full rounded-2xl border bg-white px-4 py-2.5 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest ${
          error ? 'border-clay' : 'border-ink/20'
        }`}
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
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-3xl">{title}</h1>
        {message && <p className="mt-3 text-muted">{message}</p>}
        {action && <div className="mt-6">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div role="alert" className="rounded-3xl bg-white px-6 py-6 ring-1 ring-clay/30">
      <div className="flex items-start gap-3">
        <AlertCircle size={22} className="mt-0.5 shrink-0 text-clay" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-lg font-medium text-clay">{title}</h2>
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
