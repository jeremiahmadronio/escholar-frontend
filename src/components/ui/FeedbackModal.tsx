import { useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export type FeedbackVariant = 'success' | 'error';

interface FeedbackModalProps {
  open: boolean;
  variant: FeedbackVariant;
  title: string;
  message: string;
  confirmLabel?: string;
  onClose: () => void;
}

const MARK_STYLES: Record<FeedbackVariant, string> = {
  success: 'bg-emerald-500 shadow-emerald-600/25',
  error: 'bg-rose-500 shadow-rose-600/25',
};

/** Success or error notification modal with keyboard Escape support. */
const FeedbackModal = ({
  open,
  variant,
  title,
  message,
  confirmLabel = 'Done',
  onClose,
}: FeedbackModalProps) => {
  const actionButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    actionButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  const Icon = variant === 'success' ? Check : X;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close result"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-slate-950/30 backdrop-blur-xs"
          />

          {/* Dialog panel */}
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-title"
            aria-describedby="feedback-description"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative mt-5 w-full max-w-sm rounded-xl border border-slate-200 bg-white px-6 pb-6 pt-10 text-center shadow-xl shadow-slate-900/10"
          >
            {/* Floating Icon Badge */}
            <div
              className={`absolute left-1/2 top-0 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white text-white shadow-md ${MARK_STYLES[variant]}`}
            >
              <Icon size={23} strokeWidth={2.75} />
            </div>

            <h2
              id="feedback-title"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              {title}
            </h2>

            <p
              id="feedback-description"
              className="mx-auto mt-2 max-w-xs text-sm leading-5 text-slate-500"
            >
              {message}
            </p>

            <button
              ref={actionButtonRef}
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-primary/20 transition-colors hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary/40 focus:ring-offset-2"
            >
              {confirmLabel}
            </button>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FeedbackModal;
