import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/** Small pill badge displayed in chart card headers. */
export function CardPill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
      {children}
    </span>
  );
}

interface ChartCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  badge?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bleed?: boolean;
  className?: string;
}

/** Card wrapper for charts with optional header icon, badge, actions, and footer. */
export function ChartCard({
  title,
  description,
  icon: Icon,
  badge,
  headerRight,
  children,
  footer,
  bleed = false,
  className = '',
}: ChartCardProps) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {Icon && (
              <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            )}
            <h3 className="text-base font-bold leading-tight text-slate-900">
              {title}
            </h3>
            {badge && <div className="ml-1">{badge}</div>}
          </div>
          {description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {description}
            </p>
          )}
        </div>
        {headerRight}
      </div>

      <div className={bleed ? '-mx-2' : ''}>{children}</div>

      {footer && (
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          {footer}
        </div>
      )}
    </div>
  );
}
