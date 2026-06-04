import type { ReactNode } from 'react';

interface DetailHeaderProps {
  name: string;
  subtitle?: string;
  avatar?: ReactNode;
  status?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || '—';

/** Sidebar header card displaying a record's avatar, title, status, and actions. */
const DetailHeader = ({
  name,
  subtitle,
  avatar,
  status,
  meta,
  actions,
}: DetailHeaderProps) => (
  <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex items-center gap-3.5 lg:flex-col lg:items-center lg:text-center">
      {avatar ?? (
        <div
          aria-hidden="true"
          className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-xl font-bold text-primary lg:h-28 lg:w-28"
        >
          {getInitials(name)}
        </div>
      )}
      <div className="min-w-0 lg:w-full">
        <h1 className="break-words text-xl font-bold tracking-tight text-slate-900 lg:text-2xl">
          {name}
        </h1>
        {subtitle && (
          <p className="mt-1 break-words text-base text-slate-500">{subtitle}</p>
        )}
      </div>
    </div>

    {(status || meta) && (
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 lg:justify-center">
        {status}
        {meta}
      </div>
    )}

    {actions && (
      <div className="mt-5 border-t border-slate-100 pt-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 lg:text-center">
          Account actions
        </h2>
        <div className="grid gap-2">{actions}</div>
      </div>
    )}
  </aside>
);

export default DetailHeader;
