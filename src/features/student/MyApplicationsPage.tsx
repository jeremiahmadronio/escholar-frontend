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
  Eye,
  FileSearch,
  FileText,
  FileX2,
  GraduationCap,
  MoreVertical,
  X,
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
  studentScholarshipApi,
  type StudentApplicationStats,
  type StudentApplicationSummary,
} from '../../config/api/scholarship.api';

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

const formatGrantBenefit = (row: StudentApplicationSummary): string => {
  if (row.monthlyAllowance !== null && row.monthlyAllowance !== undefined) {
    return `₱${row.monthlyAllowance.toLocaleString('en-US', {
      maximumFractionDigits: 0,
    })} / mo`;
  }
  if (row.tuitionSubsidy !== null && row.tuitionSubsidy !== undefined) {
    return `₱${row.tuitionSubsidy.toLocaleString('en-US', {
      maximumFractionDigits: 0,
    })} / sem`;
  }
  return '—';
};

const getStatusBadgeProps = (
  status: string
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } => {
  switch (status.toUpperCase()) {
    case 'APPROVED':
      return { label: 'Approved', tone: 'success' };
    case 'REJECTED':
    case 'CLOSED':
      return { label: 'Rejected', tone: 'danger' };
    case 'CANCELLED':
      return { label: 'Cancelled', tone: 'danger' };
    default:
      return { label: 'Under Review', tone: 'warning' };
  }
};

const isUnderReviewStatus = (status: string) => {
  const upper = status.toUpperCase();
  return (
    upper !== 'APPROVED' &&
    upper !== 'REJECTED' &&
    upper !== 'CLOSED' &&
    upper !== 'CANCELLED'
  );
};

/** Student applications tracker showing status KPIs, submission history, and cancellation actions. */
const MyApplicationsPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<StudentApplicationStats | null>(null);
  const [applications, setApplications] = useState<StudentApplicationSummary[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [cancelTarget, setCancelTarget] =
    useState<StudentApplicationSummary | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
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
  const [actionMenu, setActionMenu] = useState<{
    row: StudentApplicationSummary;
    top: number;
    left: number;
  } | null>(null);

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

  const handleOpenActionMenu = (
    e: MouseEvent<HTMLButtonElement>,
    row: StudentApplicationSummary
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setActionMenu((prev) =>
      prev?.row.id === row.id
        ? null
        : {
            row,
            top: rect.bottom + 6,
            left: Math.max(12, rect.right - 168),
          }
    );
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [statsRes, listRes] = await Promise.all([
        studentScholarshipApi.getMyApplicationStats(),
        studentScholarshipApi.listMyApplications(),
      ]);
      if (statsRes.data) setStats(statsRes.data);
      if (listRes.data) setApplications(listRes.data);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load applications.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const statItems: StatItem[] = useMemo(
    () => [
      {
        label: 'Total Submitted',
        value: stats?.totalSubmitted ?? 0,
        sublabel: 'Active applications',
        icon: FileText,
      },
      {
        label: 'Under Review',
        value: stats?.underReview ?? 0,
        sublabel: 'Evaluation in progress',
        icon: FileSearch,
      },
      {
        label: 'Grants Awarded',
        value: stats?.approved ?? 0,
        sublabel: 'Active scholar beneficiary',
        icon: GraduationCap,
      },
      {
        label: 'Rejected / Closed',
        value: stats?.rejected ?? 0,
        sublabel: 'Not qualified',
        icon: FileX2,
      },
    ],
    [stats]
  );

  const filters: DataTableFilter<StudentApplicationSummary>[] = useMemo(
    () => [
      { key: 'all', label: 'All' },
      {
        key: 'review',
        label: 'Under Review',
        predicate: (row) => isUnderReviewStatus(row.status),
      },
      {
        key: 'approved',
        label: 'Approved',
        predicate: (row) => row.status.toUpperCase() === 'APPROVED',
      },
      {
        key: 'rejected',
        label: 'Rejected',
        predicate: (row) => {
          const upper = row.status.toUpperCase();
          return upper === 'REJECTED' || upper === 'CLOSED';
        },
      },
      {
        key: 'cancelled',
        label: 'Cancelled',
        predicate: (row) => row.status.toUpperCase() === 'CANCELLED',
      },
    ],
    []
  );

  const columns: DataTableColumn<StudentApplicationSummary>[] = useMemo(
    () => [
      {
        key: 'program',
        header: 'Scholarship Program',
        render: (row) => (
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {row.scholarshipTitle}
            </p>
            <p className="mt-0.5 text-xs text-slate-400">
              {row.referenceCode}
            </p>
          </div>
        ),
      },
      {
        key: 'provider',
        header: 'Provider Agency',
        render: (row) => (
          <span className="text-sm font-medium text-slate-700">
            {row.providerName}
          </span>
        ),
      },
      {
        key: 'grant',
        header: 'Grant Benefit',
        render: (row) => (
          <span className="text-sm font-bold text-primary">
            {formatGrantBenefit(row)}
          </span>
        ),
      },
      {
        key: 'date',
        header: 'Date Applied',
        render: (row) => (
          <span className="text-sm text-slate-600">
            {formatShortDate(row.submittedAt)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => {
          const badge = getStatusBadgeProps(row.status);
          return <StatusBadge label={badge.label} tone={badge.tone} />;
        },
      },
      {
        key: 'actions',
        header: 'Actions',
        align: 'right',
        render: (row) => (
          <button
            type="button"
            onClick={(e) => handleOpenActionMenu(e, row)}
            aria-label={`Actions for ${row.scholarshipTitle}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <MoreVertical size={16} />
          </button>
        ),
      },
    ],
    []
  );

  const handleOpenDetails = (row: StudentApplicationSummary) => {
    navigate(`/student/applications/${row.id}`);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await studentScholarshipApi.cancelMyApplication(cancelTarget.id);
      const cancelledTitle = cancelTarget.scholarshipTitle;
      setCancelTarget(null);
      await loadData();
      setFeedback({
        open: true,
        variant: 'success',
        title: 'Application Cancelled',
        message: `Your application for "${cancelledTitle}" has been cancelled. You can re-apply anytime before the deadline.`,
      });
    } catch (err) {
      setCancelTarget(null);
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Cancellation Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to cancel application.',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Applications
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track evaluation status and decision updates for your submitted
          applications.
        </p>
      </div>

      <StatsGrid items={statItems} />

      {errorMessage ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          {errorMessage}
        </div>
      ) : isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          Loading your applications...
        </div>
      ) : (
        <DataTable
          data={applications}
          columns={columns}
          rowKey={(row) => row.id}
          searchPlaceholder="Search by scholarship, provider, or reference code..."
          searchFilter={(row, q) =>
            `${row.scholarshipTitle} ${row.providerName} ${row.referenceCode}`
              .toLowerCase()
              .includes(q)
          }
          filters={filters}
          filterVariant="tabs"
          emptyMessage="You haven't submitted any scholarship applications yet."
        />
      )}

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
                const target = actionMenu.row;
                setActionMenu(null);
                handleOpenDetails(target);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye size={14} className="text-slate-400" />
              View details
            </button>
            {isUnderReviewStatus(actionMenu.row.status) && (
              <button
                type="button"
                onClick={() => {
                  const target = actionMenu.row;
                  setActionMenu(null);
                  setCancelTarget(target);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <X size={14} className="text-rose-500" />
                Cancel application
              </button>
            )}
          </div>,
          document.body
        )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Application"
        message={
          cancelTarget
            ? `Are you sure you want to cancel your application for "${cancelTarget.scholarshipTitle}"? It will no longer be reviewed by the provider.`
            : ''
        }
        confirmLabel="Cancel Application"
        cancelLabel="Keep Application"
        variant="danger"
        isConfirming={isCancelling}
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => {
          if (!isCancelling) setCancelTarget(null);
        }}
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

export default MyApplicationsPage;
