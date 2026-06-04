import type { ReactNode } from 'react';

export interface DetailField {
  label: string;
  value: ReactNode;
}

interface DetailInfoCardProps {
  title: string;
  fields: DetailField[];
  children?: ReactNode;
  columns?: 1 | 2 | 3;
}

/** Card that renders labeled key-value fields in a responsive grid. */
const DetailInfoCard = ({
  title,
  fields,
  children,
  columns = 2,
}: DetailInfoCardProps) => {
  const columnClass = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  }[columns];

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="border-b border-slate-100 pb-4 text-base font-semibold text-slate-900">
        {title}
      </h3>
      {fields.length > 0 && (
        <dl className={`mt-5 grid gap-x-8 gap-y-6 ${columnClass}`}>
          {fields.map((field) => (
            <div key={field.label} className="min-w-0">
              <dt className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                {field.label}
              </dt>
              <dd className="mt-1.5 break-words text-base leading-6 text-slate-800">
                {field.value || '—'}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children && <div className="mt-5">{children}</div>}
    </section>
  );
};

export default DetailInfoCard;
