import { useEffect, useRef } from 'react';
import { AlertTriangle, Archive, LoaderCircle, RotateCcw, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export type ConfirmVariant = 'primary' | 'success' | 'warning' | 'danger';

interface ConfirmModalProps {
  open: boolean;
  variant?: ConfirmVariant;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isConfirming?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const BADGE_STYLES: Record<ConfirmVariant, string> = {
  primary: 'bg-primary shadow-primary/25',
  success: 'bg-emerald-500 shadow-emerald-600/25',
  warning: 'bg-amber-500 shadow-amber-600/25',
  danger: 'bg-rose-500 shadow-rose-600/25',
};

const BUTTON_STYLES: Record<ConfirmVariant, string> = {
  primary: 'bg-primary hover:bg-primary-hover focus:ring-primary/40 shadow-primary/20',
  success: 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/40 shadow-emerald-600/20',
  warning: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500/40 shadow-amber-600/20',
  danger: 'bg-rose-600 hover:bg-rose-700 focus:ring-rose-500/40 shadow-rose-600/20',
};

/** Confirmation dialog with color variants and loading state for user actions. */
const ConfirmModal = ({
  open,
  variant = 'primary',
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isConfirming = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) => {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    cancelButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isConfirming) onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isConfirming, onClose, open]);

  const Icon =
    variant === 'danger'
      ? Trash2
      : variant === 'warning'
        ? Archive
        : variant === 'success'
          ? RotateCcw
          : AlertTriangle;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close confirmation"
            disabled={isConfirming}
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-slate-950/30 backdrop-blur-xs"
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-description"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative mt-5 w-full max-w-[400px] rounded-xl border border-slate-200 bg-white px-6 pb-6 pt-10 text-center shadow-xl shadow-slate-900/10"
          >
            <div
              className={`absolute left-1/2 top-0 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white text-white shadow-md ${BADGE_STYLES[variant]}`}
            >
              <Icon size={21} strokeWidth={2.25} />
            </div>

            <h2
              id="confirm-title"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              {title}
            </h2>

            <p
              id="confirm-description"
              className="mx-auto mt-2 max-w-xs text-sm leading-5 text-slate-500"
            >
              {message}
            </p>

            <div className="mt-6 flex items-center gap-2.5">
              <button
                ref={cancelButtonRef}
                type="button"
                disabled={isConfirming}
                onClick={onClose}
                className="flex-1 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={isConfirming}
                onClick={onConfirm}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_STYLES[variant]}`}
              >
                {isConfirming && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                {confirmLabel}
              </button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ConfirmModal;
