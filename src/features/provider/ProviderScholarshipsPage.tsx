import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  Award,
  BookOpen,
  Eye,
  MoreVertical,
  Plus,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { StatsGrid, type StatItem } from '../../components/ui/StatsCard';
import DataTable, {
  type DataTableColumn,
  type DataTableFilter,
} from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import {
  providerScholarshipApi,
  type ProviderScholarshipKpi,
  type ProviderScholarshipSummary,
} from '../../config/api/scholarship.api';

interface ActionMenuState {
  row: ProviderScholarshipSummary;
  top: number;
  left: number;
}

const SHORT_COURSE_LABELS: Record<string, string> = {
  'All Accredited Programs': 'All Courses',
  'STEM / Computer Science & IT': 'STEM & IT',
  'Engineering & Tech': 'Engineering',
  'Business & Accountancy': 'Business',
  'Teacher Education': 'Education',
  'Health Sciences / Nursing': 'Health Sciences',
  'Arts & Humanities': 'Arts',
  'Social Sciences': 'Social Sciences',
};

const formatProgramSubtitle = (row: ProviderScholarshipSummary): string => {
  const yearText = row.yearLevel === 'ANY' ? 'All Levels' : row.yearLevel;
  if (row.targetCourses.length === 0) {
    return `All Courses · ${yearText}`;
  }
  if (row.targetCourses.length === 1) {
    const label =
      SHORT_COURSE_LABELS[row.targetCourses[0]] ?? row.targetCourses[0];
    return `${label} · ${yearText}`;
  }
  return `${row.targetCourses.length} Courses · ${yearText}`;
};

const formatShortDate = (iso: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const getStatusBadgeProps = (
  status: string
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } => {
  switch (status.toUpperCase()) {
    case 'PUBLISHED':
      return { label: 'Published', tone: 'success' };
    case 'CLOSED':
      return { label: 'Closed', tone: 'neutral' };
    default:
      return { label: 'Draft', tone: 'neutral' };
  }
};

/** Provider page for managing scholarship programs, KPIs, status changes, and duplication. */
const ProviderScholarshipsPage = () => {
  const navigate = useNavigate();

  const [kpis, setKpis] = useState<ProviderScholarshipKpi | null>(null);
  const [programs, setPrograms] = useState<ProviderScholarshipSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [actionMenu, setActionMenu] = useState<ActionMenuState | null>(null);
  const [archiveTarget, setArchiveTarget] =
    useState<ProviderScholarshipSummary | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<ProviderScholarshipSummary | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [feedback, setFeedback] = useState<{
    open: boolean;
    variant: FeedbackVariant;
    title: string;
    message: string;
  }>({
    open: false,
    variant: 'success',
    title: '',
    message: '',
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [kpiRes, listRes] = await Promise.all([
        providerScholarshipApi.getKpis(),
        providerScholarshipApi.listScholarships(),
      ]);
      if (kpiRes.data) setKpis(kpiRes.data);
      if (listRes.data) setPrograms(listRes.data);
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Load Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to load scholarship programs.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!actionMenu) return;
    const close = () => setActionMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [actionMenu]);

  const kpiItems: StatItem[] = useMemo(() => {
    const published = kpis?.publishedPrograms ?? 0;
    const totalSlots = kpis?.totalSlotsOffered ?? 0;
    const totalApplicants = kpis?.totalApplicants ?? 0;
    const filledSlots = kpis?.filledSlots ?? 0;
    const utilization = kpis?.slotUtilizationPercent ?? 0;

    return [
      {
        label: 'Published Programs',
        value: published.toLocaleString(),
        sublabel: 'Currently accepting applicants',
        icon: BookOpen,
      },
      {
        label: 'Total Slots Offered',
        value: totalSlots.toLocaleString(),
        sublabel: 'Across active & closed programs',
        icon: Award,
      },
      {
        label: 'Total Applicants',
        value: totalApplicants.toLocaleString(),
        sublabel: 'Submitted student applications',
        icon: Users,
      },
      {
        label: 'Slot Utilization',
        value: `${utilization.toFixed(1)}%`,
        sublabel: `${filledSlots.toLocaleString()} of ${totalSlots.toLocaleString()} slots filled`,
        icon: TrendingUp,
      },
    ];
  }, [kpis]);

  const filters: DataTableFilter<ProviderScholarshipSummary>[] = useMemo(
    () => [
      { key: 'ALL', label: 'All' },
      {
        key: 'PUBLISHED',
        label: 'Published',
        predicate: (r) => r.status.toUpperCase() === 'PUBLISHED',
      },
      {
        key: 'DRAFT',
        label: 'Draft',
        predicate: (r) => r.status.toUpperCase() === 'DRAFT',
      },
      {
        key: 'CLOSED',
        label: 'Closed',
        predicate: (r) => r.status.toUpperCase() === 'CLOSED',
      },
    ],
    []
  );

  const handleOpenActionMenu = (
    e: MouseEvent<HTMLButtonElement>,
    row: ProviderScholarshipSummary
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setActionMenu((prev) =>
      prev?.row.id === row.id
        ? null
        : {
            row,
            top: rect.bottom + 6,
            left: Math.max(12, rect.right - 180),
          }
    );
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setIsProcessing(true);
    try {
      await providerScholarshipApi.updateStatus(archiveTarget.id, 'ARCHIVED');
      const archivedTitle = archiveTarget.title;
      setArchiveTarget(null);
      await loadData();
      setFeedback({
        open: true,
        variant: 'success',
        title: 'Program Archived',
        message: `"${archivedTitle}" has been archived.`,
      });
    } catch (err) {
      setArchiveTarget(null);
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Archive Failed',
        message:
          err instanceof Error ? err.message : 'Failed to archive program.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsProcessing(true);
    try {
      await providerScholarshipApi.deleteScholarship(deleteTarget.id);
      const deletedTitle = deleteTarget.title;
      setDeleteTarget(null);
      await loadData();
      setFeedback({
        open: true,
        variant: 'success',
        title: 'Program Deleted',
        message: `"${deletedTitle}" has been removed.`,
      });
    } catch (err) {
      setDeleteTarget(null);
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Delete Failed',
        message:
          err instanceof Error ? err.message : 'Failed to delete program.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const columns: DataTableColumn<ProviderScholarshipSummary>[] = [
    {
      key: 'program',
      header: 'Program',
      className: 'min-w-[280px]',
      render: (row) => (
        <div className="min-w-0 py-1.5">
          <button
            type="button"
            onClick={() => navigate(`/provider/programs/${row.id}`)}
            className="block truncate text-left text-[15.5px] font-semibold leading-snug text-slate-900 transition-colors hover:text-primary"
          >
            {row.title}
          </button>
          <p className="mt-1 truncate text-[13px] font-normal text-slate-500">
            {formatProgramSubtitle(row)}
          </p>
        </div>
      ),
    },
    {
      key: 'slots',
      header: 'Slots',
      className: 'w-[160px]',
      render: (row) => {
        const total = row.slotsAvailable ?? 0;
        const pct = total > 0 ? Math.min(100, (row.filledSlots / total) * 100) : 0;

        return (
          <div className="w-28 space-y-2 py-1">
            <p className="text-sm tabular-nums leading-none">
              <span className="font-semibold text-slate-900">
                {row.filledSlots}
              </span>
              <span className="font-normal text-slate-400">
                /{total > 0 ? total : '—'}
              </span>
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'applicants',
      header: 'Applicants',
      className: 'w-[135px]',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums text-slate-800">
          <Users size={16} className="text-slate-400" />
          {row.applicantCount.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'window',
      header: 'Window',
      className: 'w-[240px] whitespace-nowrap',
      render: (row) => (
        <span className="text-[13.5px] font-normal text-slate-600">
          {row.applicationStart && row.applicationEnd
            ? `${formatShortDate(row.applicationStart)} → ${formatShortDate(row.applicationEnd)}`
            : 'Dates not set'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-[130px]',
      render: (row) => {
        const badge = getStatusBadgeProps(row.status);
        return <StatusBadge label={badge.label} tone={badge.tone} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'center',
      className: 'w-[90px]',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => handleOpenActionMenu(e, row)}
          aria-label={`Actions for ${row.title}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <MoreVertical size={17} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Scholarship Programs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage, monitor, and publish your scholarship grants.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/provider/programs/create')}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-primary-hover"
        >
          <Plus size={16} />
          New Scholarship
        </button>
      </div>

      {/* KPI Grid */}
      <StatsGrid items={kpiItems} />

      {/* Programs Table */}
      <DataTable
        data={programs}
        columns={columns}
        rowKey={(row) => row.id}
        filters={filters}
        filterVariant="tabs"
        showFilterCount
        searchPlaceholder="Search by title..."
        searchFilter={(row, q) => row.title.toLowerCase().includes(q)}
        pageSize={6}
        emptyMessage={
          isLoading
            ? 'Loading scholarship programs...'
            : 'No scholarship programs found. Click "New Scholarship" to create one.'
        }
      />

      {/* Row Action Menu Portal */}
      {actionMenu &&
        createPortal(
          <div
            style={{ top: actionMenu.top, left: actionMenu.left }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl shadow-slate-900/10"
          >
            <button
              type="button"
              onClick={() => {
                const id = actionMenu.row.id;
                setActionMenu(null);
                navigate(`/provider/programs/${id}`);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye size={14} className="text-slate-400" />
              View details
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => {
                const target = actionMenu.row;
                setActionMenu(null);
                setArchiveTarget(target);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Archive size={14} className="text-slate-400" />
              Archive
            </button>

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => {
                const target = actionMenu.row;
                setActionMenu(null);
                setDeleteTarget(target);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
            >
              <Trash2 size={14} />
              Delete
            </button>
          </div>,
          document.body
        )}

      <ConfirmModal
        open={Boolean(archiveTarget)}
        title="Archive Scholarship Program"
        message={
          archiveTarget
            ? `Are you sure you want to archive "${archiveTarget.title}"?`
            : ''
        }
        confirmLabel="Archive"
        variant="warning"
        isConfirming={isProcessing}
        onConfirm={handleConfirmArchive}
        onClose={() => setArchiveTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Scholarship Program"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        isConfirming={isProcessing}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <FeedbackModal
        open={feedback.open}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
};

export default ProviderScholarshipsPage;
