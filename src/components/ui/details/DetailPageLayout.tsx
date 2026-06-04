import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface DetailPageLayoutProps {
  backLabel: string;
  header?: ReactNode;
  children: ReactNode;
  onBack: () => void;
}

/** Two-column page shell with a back button, optional sidebar header, and main content area. */
const DetailPageLayout = ({
  backLabel,
  header,
  children,
  onBack,
}: DetailPageLayoutProps) => (
  <div className="space-y-4">
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-primary"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      {backLabel}
    </button>

    {header ? (
      <div className="grid items-start gap-5 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:gap-6">
        <div className="min-w-0">{header}</div>
        <div className="min-w-0">{children}</div>
      </div>
    ) : (
      children
    )}
  </div>
);

export default DetailPageLayout;
