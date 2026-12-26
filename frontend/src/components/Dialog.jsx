import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Modal built on <dialog>: the browser handles focus trapping, Escape and
 * returning focus to the button that opened it.
 */
export default function Dialog({ open, onClose, title, description, children, dismissible = true }) {
  const ref = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleCancel(event) {
    // Escape key: let React state decide whether the dialog closes.
    event.preventDefault();
    if (dismissible) onClose();
  }

  function handleClick(event) {
    // A click on the backdrop lands on the <dialog> element itself.
    if (event.target === ref.current && dismissible) onClose();
  }

  return (
    <dialog
      ref={ref}
      onCancel={handleCancel}
      onClick={handleClick}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-[2rem] border border-ink/8 bg-white p-0 text-ink backdrop:bg-ink/40"
    >
      {open && (
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-2xl leading-tight tracking-[-0.01em] sm:text-[1.75rem]">
              {title}
            </h2>
            {dismissible && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-ink/5"
              >
                <X size={20} aria-hidden="true" />
              </button>
            )}
          </div>
          {description && (
            <p id={descriptionId} className="mt-2 text-muted">
              {description}
            </p>
          )}
          <div className="mt-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
