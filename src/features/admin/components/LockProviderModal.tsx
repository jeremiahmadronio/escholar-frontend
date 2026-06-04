import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { LoaderCircle, X } from 'lucide-react';
import { formControlClass } from './FormField';

interface LockProviderModalProps {
  open: boolean;
  organizationName: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: { lockUntil?: string; remarks?: string }) => Promise<void>;
}

const toLocalDatetimeInputMin = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

/** Modal for locking an account with an optional unlock schedule and reason. */
const LockProviderModal = ({
  open,
  organizationName,
  isSubmitting,
  onClose,
  onConfirm,
}: LockProviderModalProps) => {
  const [lockUntil, setLockUntil] = useState('');
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) {
      setLockUntil('');
      setRemarks('');
      setError('');
      return;
    }
    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose, open]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (lockUntil) {
      const selected = new Date(lockUntil);
      if (Number.isNaN(selected.getTime()) || selected <= new Date()) {
        setError('Lock until date and time must be in the future.');
        return;
      }
    }

    const formattedLockUntil = lockUntil
      ? lockUntil.length === 16
        ? `${lockUntil}:00`
        : lockUntil
      : undefined;

    await onConfirm({
      ...(formattedLockUntil ? { lockUntil: formattedLockUntil } : {}),
      ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lock-provider-title"
        tabIndex={-1}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl outline-none"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="lock-provider-title"
              className="text-base font-bold text-slate-900"
            >
              Lock provider account
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Restrict access for{' '}
              <span className="font-semibold text-slate-700">
                {organizationName}
              </span>
              .
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close lock modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {error}
            </p>
          )}

          <div>
            <label
              htmlFor="lockUntil"
              className="block text-xs font-semibold text-slate-700"
            >
              Lock until{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="lockUntil"
              type="datetime-local"
              min={toLocalDatetimeInputMin()}
              value={lockUntil}
              disabled={isSubmitting}
              onChange={(event) => {
                setLockUntil(event.target.value);
                setError('');
              }}
              className={`${formControlClass} mt-1.5`}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Leave blank to lock the account indefinitely until manually restored.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="lockRemarks"
                className="block text-xs font-semibold text-slate-700"
              >
                Reason / remarks{' '}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {remarks.length}/255
              </span>
            </div>
            <textarea
              id="lockRemarks"
              rows={3}
              maxLength={255}
              value={remarks}
              disabled={isSubmitting}
              placeholder="e.g. Pending document verification or policy violation..."
              onChange={(event) => setRemarks(event.target.value)}
              className="mt-1.5 w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50"
            />
          </div>

          <footer className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <LoaderCircle size={14} className="animate-spin" />
              )}
              {isSubmitting ? 'Locking…' : 'Lock account'}
            </button>
          </footer>
        </form>
      </section>
    </div>,
    document.body
  );
};

export default LockProviderModal;
