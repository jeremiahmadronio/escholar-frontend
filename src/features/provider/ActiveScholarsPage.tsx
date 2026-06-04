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
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  MoreVertical,
  Send,
  Users,
  X,
} from 'lucide-react';
import { StatsGrid, type StatItem } from '../../components/ui/StatsCard';
import DataTable, {
  type DataTableColumn,
  type DataTableFilter,
} from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import {
  providerApplicationApi,
  type ProviderScholarItem,
} from '../../config/api/scholarship.api';

const DEFAULT_NOTICE_TEMPLATE =
  'Congratulations on your scholarship approval! Please submit your active mobile number and preferred contact channel (e.g., Messenger, Viber, or alternate email) so our coordinator can contact you directly regarding grant claiming.';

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

/** Provider page listing approved scholars with grant notice and messaging actions. */
const ActiveScholarsPage = () => {
  const navigate = useNavigate();
  const [scholars, setScholars] = useState<ProviderScholarItem[]>([]);
  const [selectedScholarshipId, setSelectedScholarshipId] =
    useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  const [noticeTarget, setNoticeTarget] = useState<ProviderScholarItem | null>(
    null
  );
  const [noticeMessage, setNoticeMessage] = useState('');
  const [isSendingNotice, setIsSendingNotice] = useState(false);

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
    row: ProviderScholarItem;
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

  const loadScholars = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await providerApplicationApi.listActiveScholars();
      if (res.data) setScholars(res.data);
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Load Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to load active scholars.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadScholars();
  }, [loadScholars]);

  const scholarshipOptions = useMemo(() => {
    const map = new Map<number, string>();
    scholars.forEach((s) => {
      if (!map.has(s.scholarshipId)) {
        map.set(s.scholarshipId, s.scholarshipTitle);
      }
    });
    return Array.from(map.entries()).map(([id, title]) => ({
      id: String(id),
      title,
    }));
  }, [scholars]);

  const filteredByScholarship = useMemo(() => {
    if (selectedScholarshipId === 'ALL') return scholars;
    return scholars.filter(
      (s) => String(s.scholarshipId) === selectedScholarshipId
    );
  }, [scholars, selectedScholarshipId]);

  const handleOpenNoticeModal = (row: ProviderScholarItem) => {
    setNoticeTarget(row);
    setNoticeMessage(row.providerNotice || DEFAULT_NOTICE_TEMPLATE);
  };

  const handleSendNotice = async () => {
    if (!noticeTarget || !noticeMessage.trim()) return;
    setIsSendingNotice(true);
    try {
      await providerApplicationApi.sendScholarNotice(
        noticeTarget.id,
        noticeMessage.trim()
      );
      const studentName = noticeTarget.studentName;
      setNoticeTarget(null);
      await loadScholars();
      setFeedback({
        open: true,
        variant: 'success',
        title: 'Notice Sent',
        message: `Coordination notice has been sent to ${studentName}. They can now view it and submit their contact details in My Applications.`,
      });
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Send Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to send notice to scholar.',
      });
    } finally {
      setIsSendingNotice(false);
    }
  };

  const handleOpenActionMenu = (
    e: MouseEvent<HTMLButtonElement>,
    row: ProviderScholarItem
  ) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setActionMenu((prev) =>
      prev?.row.id === row.id
        ? null
        : {
            row,
            top: rect.bottom + 6,
            left: Math.max(12, rect.right - 190),
          }
    );
  };

  const contactSubmittedCount = useMemo(
    () => scholars.filter((s) => Boolean(s.scholarContactNumber)).length,
    [scholars]
  );

  const awaitingContactCount = scholars.length - contactSubmittedCount;

  const noticesSentCount = useMemo(
    () => scholars.filter((s) => Boolean(s.providerNotice)).length,
    [scholars]
  );

  const kpiItems: StatItem[] = useMemo(
    () => [
      {
        label: 'Active Scholars',
        value: isLoading ? '—' : scholars.length,
        sublabel: 'Approved beneficiaries',
        icon: Users,
      },
      {
        label: 'Contact Submitted',
        value: isLoading ? '—' : contactSubmittedCount,
        sublabel: 'Ready for coordination',
        icon: CheckCircle2,
      },
      {
        label: 'Awaiting Contact',
        value: isLoading ? '—' : awaitingContactCount,
        sublabel: 'Pending student response',
        icon: Clock,
      },
      {
        label: 'Notices Sent',
        value: isLoading ? '—' : noticesSentCount,
        sublabel: 'Coordination requests',
        icon: Bell,
      },
    ],
    [
      awaitingContactCount,
      contactSubmittedCount,
      isLoading,
      noticesSentCount,
      scholars.length,
    ]
  );

  const filters: DataTableFilter<ProviderScholarItem>[] = useMemo(
    () => [
      { key: 'ALL', label: 'All' },
      {
        key: 'CONTACT_SUBMITTED',
        label: 'Contact Submitted',
        predicate: (r) => Boolean(r.scholarContactNumber),
      },
      {
        key: 'AWAITING_CONTACT',
        label: 'Awaiting Contact',
        predicate: (r) => !r.scholarContactNumber,
      },
    ],
    []
  );

  const columns: DataTableColumn<ProviderScholarItem>[] = [
    {
      key: 'scholar',
      header: 'Scholar',
      className: 'min-w-[240px]',
      render: (row) => (
        <div className="min-w-0 py-1">
          <button
            type="button"
            onClick={() => navigate(`/provider/applicants/${row.id}`)}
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
      header: 'Scholarship Program',
      className: 'min-w-[210px]',
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-800">
            {row.scholarshipTitle}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Approved {formatShortDate(row.approvedAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Submitted Contact',
      className: 'min-w-[210px]',
      render: (row) =>
        row.scholarContactNumber ? (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {row.scholarContactNumber}
            </p>
            <p className="mt-0.5 truncate text-[11.5px] text-slate-500">
              {row.scholarContactChannel || row.studentEmail}
            </p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Awaiting submission</span>
        ),
    },
    {
      key: 'noticeStatus',
      header: 'Coordination',
      className: 'w-[165px]',
      render: (row) => {
        if (row.scholarContactNumber) {
          return <StatusBadge label="Contact Received" tone="success" />;
        }
        if (row.providerNotice) {
          return <StatusBadge label="Notice Sent" tone="warning" />;
        }
        return <StatusBadge label="No Notice Yet" tone="neutral" />;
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
            Active Scholars
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Send coordination notices and view contact info of approved scholars
            for grant claiming.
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

      {/* Scholars Table */}
      <DataTable
        data={filteredByScholarship}
        columns={columns}
        rowKey={(row) => row.id}
        filters={filters}
        filterVariant="tabs"
        showFilterCount
        searchPlaceholder="Search scholar, school, or ID"
        searchFilter={(row, q) =>
          row.studentName.toLowerCase().includes(q) ||
          row.referenceCode.toLowerCase().includes(q) ||
          (row.school?.toLowerCase().includes(q) ?? false) ||
          row.scholarshipTitle.toLowerCase().includes(q)
        }
        pageSize={8}
        emptyMessage={
          isLoading
            ? 'Loading active scholars...'
            : 'No approved scholars yet. Approve applicants in Applicant Pipeline to see them here.'
        }
      />

      {/* Row Action Menu Portal */}
      {actionMenu &&
        createPortal(
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ top: actionMenu.top, left: actionMenu.left }}
            className="fixed z-50 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
          >
            <button
              type="button"
              onClick={() => {
                const target = actionMenu.row;
                setActionMenu(null);
                handleOpenNoticeModal(target);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Bell size={14} className="text-slate-500" />
              {actionMenu.row.providerNotice
                ? 'Update Notice'
                : 'Send Notice'}
            </button>
            <button
              type="button"
              onClick={() => {
                const target = actionMenu.row;
                setActionMenu(null);
                navigate(`/provider/applicants/${target.id}`);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye size={14} className="text-slate-500" />
              View Details
            </button>
          </div>,
          document.body
        )}

      {/* Send Coordination Notice Modal */}
      {noticeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => setNoticeTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Send Coordination Notice
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  To {noticeTarget.studentName} · {noticeTarget.scholarshipTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNoticeTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 px-6 py-5">
              <p className="text-xs leading-relaxed text-slate-600">
                This notice will appear on the student&apos;s{' '}
                <span className="font-semibold text-slate-800">
                  My Applications
                </span>{' '}
                page along with a form where they can submit their active
                contact info for direct coordination outside the system.
              </p>

              <div>
                <label
                  htmlFor="scholar-notice-message"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Notice / Instructions
                </label>
                <textarea
                  id="scholar-notice-message"
                  rows={4}
                  maxLength={1500}
                  value={noticeMessage}
                  onChange={(e) => setNoticeMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 outline-none focus:border-primary"
                />
                <p className="mt-1 text-right text-[11px] text-slate-400">
                  {noticeMessage.length}/1500
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
              <button
                type="button"
                onClick={() => setNoticeTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSendingNotice || !noticeMessage.trim()}
                onClick={() => void handleSendNotice()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
              >
                <Send size={13} />
                {isSendingNotice ? 'Sending...' : 'Send Notice'}
              </button>
            </div>
          </div>
        </div>
      )}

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

export default ActiveScholarsPage;
