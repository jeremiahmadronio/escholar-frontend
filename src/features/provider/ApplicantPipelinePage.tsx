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
  CheckCircle2,
  Clock,
  Eye,
  MoreVertical,
  Users,
  XCircle,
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
  providerApplicationApi,
  type ProviderApplicationStats,
  type ProviderApplicationSummary,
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

const getStatusBadgeProps = (
  status: string
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } => {
  switch (status.toUpperCase()) {
    case 'APPROVED':
      return { label: 'Approved', tone: 'success' };
    case 'REJECTED':
    case 'CLOSED':
      return { label: 'Rejected', tone: 'danger' };
    default:
      return { label: 'Under Review', tone: 'warning' };
  }
};

const isUnderReviewStatus = (status: string) => {
  const upper = status.toUpperCase();
  return upper !== 'APPROVED' && upper !== 'REJECTED' && upper !== 'CLOSED';
};

/** Provider applicant pipeline page for reviewing, filtering, approving, or rejecting submissions. */
const ApplicantPipelinePage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<ProviderApplicationStats | null>(null);
  const [applications, setApplications] = useState<
    ProviderApplicationSummary[]
  >([]);
  const [selectedScholarshipId, setSelectedScholarshipId] =
    useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  const [decisionTarget, setDecisionTarget] = useState<{
    app: ProviderApplicationSummary;
    status: 'APPROVED' | 'REJECTED';
    remarks?: string;
  } | null>(null);
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);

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
    row: ProviderApplicationSummary;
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

  const loadPipeline = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, listRes] = await Promise.all([
        providerApplicationApi.getStats(),
        providerApplicationApi.listApplications(),
      ]);
      if (statsRes.data) setStats(statsRes.data);
      if (listRes.data) setApplications(listRes.data);
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Load Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to load applicant pipeline.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPipeline();
  }, [loadPipeline]);

  const scholarshipOptions = useMemo(() => {
    const map = new Map<number, string>();
    applications.forEach((app) => {
      if (!map.has(app.scholarshipId)) {
        map.set(app.scholarshipId, app.scholarshipTitle);
      }
    });
    return Array.from(map.entries()).map(([id, title]) => ({
      id: String(id),
      title,
    }));
  }, [applications]);

  const filteredByScholarship = useMemo(() => {
    if (selectedScholarshipId === 'ALL') return applications;
    return applications.filter(
      (app) => String(app.scholarshipId) === selectedScholarshipId
    );
  }, [applications, selectedScholarshipId]);

  const handleOpenDetails = useCallback(
    (row: ProviderApplicationSummary) => {
      navigate(`/provider/applicants/${row.id}`);
    },
    [navigate]
  );

  const handleConfirmDecision = async () => {
    if (!decisionTarget) return;
    setIsSubmittingDecision(true);
    try {
      await providerApplicationApi.decideApplication(decisionTarget.app.id, {
        status: decisionTarget.status,
        reviewRemarks: decisionTarget.remarks?.trim() || undefined,
      });
      const verb =
        decisionTarget.status === 'APPROVED' ? 'approved' : 'rejected';
      const studentName = decisionTarget.app.studentName;
      setDecisionTarget(null);
      await loadPipeline();
      setFeedback({
        open: true,
        variant: 'success',
        title:
          decisionTarget.status === 'APPROVED'
            ? 'Applicant Approved'
            : 'Applicant Rejected',
        message: `${studentName}'s application has been ${verb}.`,
      });
    } catch (err) {
      setDecisionTarget(null);
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Action Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to update application status.',
      });
    } finally {
      setIsSubmittingDecision(false);
    }
  };

  const handleOpenActionMenu = (
    e: MouseEvent<HTMLButtonElement>,
    row: ProviderApplicationSummary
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

  const kpiItems: StatItem[] = useMemo(
    () => [
      {
        label: 'Total Applicants',
        value: isLoading ? '—' : (stats?.totalApplicants ?? 0),
        sublabel: 'Current active cycle',
        icon: Users,
      },
      {
        label: 'Under Review',
        value: isLoading ? '—' : (stats?.underReview ?? 0),
        sublabel: 'Awaiting your decision',
        icon: Clock,
      },
      {
        label: 'Approved',
        value: isLoading ? '—' : (stats?.approved ?? 0),
        sublabel: 'Grants awarded',
        icon: CheckCircle2,
      },
      {
        label: 'Rejected',
        value: isLoading ? '—' : (stats?.rejected ?? 0),
        sublabel: 'Did not meet criteria',
        icon: XCircle,
      },
    ],
    [isLoading, stats]
  );

  const filters: DataTableFilter<ProviderApplicationSummary>[] = useMemo(
    () => [
      { key: 'ALL', label: 'All' },
      {
        key: 'UNDER_REVIEW',
        label: 'Under Review',
        predicate: (r) => isUnderReviewStatus(r.status),
      },
      {
        key: 'APPROVED',
        label: 'Approved',
        predicate: (r) => r.status.toUpperCase() === 'APPROVED',
      },
      {
        key: 'REJECTED',
        label: 'Rejected',
        predicate: (r) => {
          const st = r.status.toUpperCase();
          return st === 'REJECTED' || st === 'CLOSED';
        },
      },
    ],
    []
  );

  const columns: DataTableColumn<ProviderApplicationSummary>[] = [
    {
      key: 'applicant',
      header: 'Applicant',
      className: 'min-w-[250px]',
      render: (row) => (
        <div className="min-w-0 py-1">
          <button
            type="button"
            onClick={() => void handleOpenDetails(row)}
            className="block truncate text-left text-[15px] font-semibold leading-snug text-slate-900 transition-colors hover:text-primary"
          >
            {row.studentName}
          </button>
          <p className="mt-0.5 truncate text-[12.5px] text-slate-500">
            {row.referenceCode}
            {row.school ? ` · ${row.school}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'scholarship',
      header: 'Scholarship',
      className: 'min-w-[220px]',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-800">
            {row.scholarshipTitle}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {row.matchPriority === 'NEEDS_REVIEW'
              ? 'TOR flagged for review'
              : 'TOR verified match'}
          </p>
        </div>
      ),
    },
    {
      key: 'gwa',
      header: 'GWA',
      className: 'w-[100px]',
      render: (row) => (
        <span className="text-sm font-semibold tabular-nums text-primary">
          {row.studentGwa !== null && row.studentGwa !== undefined
            ? row.studentGwa.toFixed(2)
            : '—'}
        </span>
      ),
    },
    {
      key: 'submittedAt',
      header: 'Date Applied',
      className: 'w-[140px]',
      render: (row) => (
        <span className="text-sm text-slate-600">
          {formatShortDate(row.submittedAt)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-[140px]',
      render: (row) => {
        const badge = getStatusBadgeProps(row.status);
        return <StatusBadge label={badge.label} tone={badge.tone} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      className: 'w-[80px]',
      render: (row) => (
        <button
          type="button"
          onClick={(e) => handleOpenActionMenu(e, row)}
          aria-label={`Actions for ${row.studentName}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        >
          <MoreVertical size={16} />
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
            Applicant Pipeline
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review students who applied to your scholarship programs.
          </p>
        </div>

        {scholarshipOptions.length > 0 && (
          <select
            value={selectedScholarshipId}
            onChange={(e) => setSelectedScholarshipId(e.target.value)}
            aria-label="Filter by scholarship program"
            className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-2xs outline-none transition-colors focus:border-primary"
          >
            <option value="ALL">All scholarships</option>
            {scholarshipOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* KPI Grid */}
      <StatsGrid items={kpiItems} />

      {/* Applicants Table */}
      <DataTable
        data={filteredByScholarship}
        columns={columns}
        rowKey={(row) => row.id}
        filters={filters}
        filterVariant="tabs"
        showFilterCount
        searchPlaceholder="Search name, school, or ID"
        searchFilter={(row, q) =>
          row.studentName.toLowerCase().includes(q) ||
          row.referenceCode.toLowerCase().includes(q) ||
          (row.school?.toLowerCase().includes(q) ?? false) ||
          row.scholarshipTitle.toLowerCase().includes(q)
        }
        pageSize={8}
        emptyMessage={
          isLoading
            ? 'Loading applicants...'
            : 'No student applications submitted to your programs yet.'
        }
      />

      {/* Row Action Menu Portal */}
      {actionMenu &&
        createPortal(
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ top: actionMenu.top, left: actionMenu.left }}
            className="fixed z-50 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
          >
            <button
              type="button"
              onClick={() => {
                const target = actionMenu.row;
                setActionMenu(null);
                void handleOpenDetails(target);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye size={14} className="text-slate-500" />
              View Details
            </button>

            {isUnderReviewStatus(actionMenu.row.status) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenu.row;
                    setActionMenu(null);
                    setDecisionTarget({ app: target, status: 'APPROVED' });
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  <CheckCircle2 size={14} />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = actionMenu.row;
                    setActionMenu(null);
                    setDecisionTarget({ app: target, status: 'REJECTED' });
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  <XCircle size={14} />
                  Reject
                </button>
              </>
            )}
          </div>,
          document.body
        )}

      {/* Confirm Approve / Reject Modal */}
      <ConfirmModal
        open={Boolean(decisionTarget)}
        title={
          decisionTarget?.status === 'APPROVED'
            ? 'Approve Applicant'
            : 'Reject Applicant'
        }
        message={
          decisionTarget?.status === 'APPROVED'
            ? `Approve ${decisionTarget.app.studentName} for "${decisionTarget.app.scholarshipTitle}"?`
            : `Reject ${decisionTarget?.app.studentName}'s application for "${decisionTarget?.app.scholarshipTitle}"?`
        }
        confirmLabel={
          decisionTarget?.status === 'APPROVED' ? 'Approve' : 'Reject'
        }
        variant={decisionTarget?.status === 'REJECTED' ? 'danger' : 'primary'}
        isConfirming={isSubmittingDecision}
        onClose={() => setDecisionTarget(null)}
        onConfirm={() => void handleConfirmDecision()}
      />

      {/* Feedback Modal */}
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

export default ApplicantPipelinePage;
