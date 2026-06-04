type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'primary';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_STYLES: Record<BadgeTone, string> = {
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-rose-50 text-rose-700',
  neutral: 'bg-slate-100 text-slate-600',
  primary: 'bg-blue-50 text-primary',
};

/** Rounded status pill styled by semantic color tone. */
const StatusBadge = ({ label, tone = 'neutral' }: StatusBadgeProps) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${TONE_STYLES[tone]}`}
    >
      {label}
    </span>
  );
};

export default StatusBadge;
