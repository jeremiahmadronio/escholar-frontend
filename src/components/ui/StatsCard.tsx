import type { LucideIcon } from 'lucide-react';

export interface StatItem {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
}

interface StatsCardProps {
  item: StatItem;
}

/** Metric card displaying a KPI label, value, optional sublabel, and icon. */
export const StatsCard = ({ item }: StatsCardProps) => {
  const Icon = item.icon;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-4 shadow-2xs flex items-center gap-4">
      <div className="w-11 h-11 rounded-xl bg-blue-50 text-primary flex items-center justify-center shrink-0">
        <Icon size={20} strokeWidth={1.9} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
          {item.label}
        </p>
        <p className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
          {item.value}
        </p>
        {item.sublabel && (
          <p className="text-xs text-slate-400 mt-0.5 truncate">
            {item.sublabel}
          </p>
        )}
      </div>
    </div>
  );
};

interface StatsGridProps {
  items: StatItem[];
}

/** Responsive four-column grid wrapper for rendering multiple StatsCard items. */
export const StatsGrid = ({ items }: StatsGridProps) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {items.map((item) => (
        <StatsCard key={item.label} item={item} />
      ))}
    </div>
  );
};
