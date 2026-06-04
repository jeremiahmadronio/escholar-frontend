import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Edit3,
  FileText,
  PlayCircle,
  Users,
  XCircle,
} from 'lucide-react';
import DetailInfoCard, {
  type DetailField,
} from '../../components/ui/DetailInfoCard';
import DetailPageLayout from '../../components/ui/details/DetailPageLayout';
import DetailSkeleton from '../../components/ui/details/DetailSkeleton';
import DetailTabs, {
  type DetailTab,
} from '../../components/ui/details/DetailTabs';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import {
  providerScholarshipApi,
  type ScholarshipResponse,
} from '../../config/api/scholarship.api';

type LoadState =
  | { id: string; kind: 'loaded'; data: ScholarshipResponse }
  | { id: string; kind: 'error'; message: string };

const formatDate = (iso: string | null) => {
  if (!iso) return 'Not set';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
};

const formatCurrency = (val: number | null) => {
  if (val === null || val === undefined) return 'Not specified';
  return `₱${val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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

/** Provider detail view of a scholarship program's benefits, eligibility rules, requirements, and essays. */
const ProviderScholarshipDetailsPage = () => {
  const navigate = useNavigate();
  const { scholarshipId = '' } = useParams();

  const [loadState, setLoadState] = useState<LoadState | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    open: boolean;
    variant: FeedbackVariant;
    title: string;
    message: string;
    redirectOnClose?: boolean;
  }>({
    open: false,
    variant: 'success',
    title: '',
    message: '',
  });

  const parsedId = Number(scholarshipId);
  const isValidId = Number.isSafeInteger(parsedId) && parsedId > 0;
  const currentState = loadState?.id === scholarshipId ? loadState : null;
  const scholarship =
    currentState?.kind === 'loaded' ? currentState.data : null;
  const errorMessage =
    currentState?.kind === 'error' ? currentState.message : null;
  const isLoading = isValidId && currentState === null;

  const fetchScholarship = useCallback(async () => {
    if (!isValidId) return;
    try {
      const res = await providerScholarshipApi.getScholarship(parsedId);
      if (!res.data) {
        setLoadState({
          id: scholarshipId,
          kind: 'error',
          message: 'Scholarship details are not available.',
        });
        return;
      }
      setLoadState({
        id: scholarshipId,
        kind: 'loaded',
        data: res.data,
      });
    } catch (err) {
      setLoadState({
        id: scholarshipId,
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to load scholarship details.',
      });
    }
  }, [isValidId, parsedId, scholarshipId]);

  useEffect(() => {
    void fetchScholarship();
  }, [fetchScholarship]);

  const handleStatusChange = async (nextStatus: 'PUBLISHED' | 'CLOSED') => {
    if (!scholarship) return;
    setIsProcessing(true);
    try {
      await providerScholarshipApi.updateStatus(scholarship.id, nextStatus);
      setIsCloseConfirmOpen(false);
      await fetchScholarship();
      setFeedback({
        open: true,
        variant: 'success',
        title: nextStatus === 'CLOSED' ? 'Program Closed' : 'Program Published',
        message:
          nextStatus === 'CLOSED'
            ? `"${scholarship.title}" is now closed and no longer accepting applications.`
            : `"${scholarship.title}" is now published and accepting applications.`,
      });
    } catch (err) {
      setIsCloseConfirmOpen(false);
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Update Failed',
        message:
          err instanceof Error ? err.message : 'Unable to update status.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isValidId) {
    return (
      <DetailPageLayout
        backLabel="Back to My Scholarships"
        onBack={() => navigate('/provider/programs')}
      >
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          Invalid scholarship program ID.
        </div>
      </DetailPageLayout>
    );
  }

  if (isLoading) {
    return (
      <DetailSkeleton
        backLabel="Back to My Scholarships"
        onBack={() => navigate('/provider/programs')}
      />
    );
  }

  if (errorMessage || !scholarship) {
    return (
      <DetailPageLayout
        backLabel="Back to My Scholarships"
        onBack={() => navigate('/provider/programs')}
      >
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {errorMessage || 'Scholarship program not found.'}
        </div>
      </DetailPageLayout>
    );
  }

  const badge = getStatusBadgeProps(scholarship.status);
  const upperStatus = scholarship.status.toUpperCase();

  const overviewFields: DetailField[] = [
    { label: 'Program Title', value: scholarship.title },
    {
      label: 'Slots Available',
      value:
        scholarship.slotsAvailable !== null
          ? scholarship.slotsAvailable.toLocaleString()
          : 'Not set',
    },
    {
      label: 'Application Start',
      value: formatDate(scholarship.applicationStart),
    },
    {
      label: 'Application End',
      value: formatDate(scholarship.applicationEnd),
    },
    { label: 'Residency Coverage', value: 'Nationwide (Philippines)' },
    { label: 'Created On', value: formatDate(scholarship.createdAt) },
  ];

  const benefitFields: DetailField[] = [
    {
      label: 'Tuition Subsidy (per semester)',
      value: formatCurrency(scholarship.tuitionSubsidy),
    },
    {
      label: 'Monthly Allowance',
      value: formatCurrency(scholarship.monthlyAllowance),
    },
    {
      label: 'Book & Connectivity Allowance',
      value: formatCurrency(scholarship.bookAllowance),
    },
  ];

  const eligibilityFields: DetailField[] = [
    {
      label: 'Minimum GWA',
      value: scholarship.enforceMinGwa
        ? `Enforced (GWA ${scholarship.minGwa?.toFixed(2) ?? '—'})`
        : 'Not enforced',
    },
    {
      label: 'Target Year Level',
      value:
        scholarship.yearLevel === 'ANY'
          ? 'All Year Levels'
          : scholarship.yearLevel,
    },
    {
      label: 'Max Household Income (annual)',
      value: formatCurrency(scholarship.maxHouseholdIncome),
    },
    {
      label: 'Residency',
      value: 'Nationwide (Philippines)',
    },
  ];

  const tabs: DetailTab[] = [
    {
      id: 'overview',
      label: 'Overview',
      content: (
        <div className="space-y-5">
          <DetailInfoCard
            title="Program Information"
            fields={overviewFields}
            columns={2}
          >
            <div className="border-t border-slate-100 pt-4">
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Description
              </p>
              <p className="mt-1.5 whitespace-pre-line text-base leading-6 text-slate-700">
                {scholarship.description || 'No description provided.'}
              </p>
            </div>
          </DetailInfoCard>

          <DetailInfoCard
            title="Grant Benefits (Reference Only)"
            fields={benefitFields}
            columns={3}
          />
        </div>
      ),
    },
    {
      id: 'eligibility',
      label: 'Eligibility',
      content: (
        <div className="space-y-5">
          <DetailInfoCard
            title="Screening Rules"
            fields={eligibilityFields}
            columns={2}
          />

          <DetailInfoCard title="Target Courses & Priority Sectors" fields={[]} columns={1}>
            <div className="space-y-5">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Target Courses
                </p>
                {scholarship.targetCourses.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {scholarship.targetCourses.map((course) => (
                      <span
                        key={course}
                        className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-primary"
                      >
                        {course}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm text-slate-500">
                    All Accredited Programs
                  </p>
                )}
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Priority Sectors
                </p>
                {scholarship.prioritySectors.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {scholarship.prioritySectors.map((sector) => (
                      <span
                        key={sector}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        {sector}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm text-slate-500">
                    No priority sectors specified.
                  </p>
                )}
              </div>
            </div>
          </DetailInfoCard>
        </div>
      ),
    },
    {
      id: 'requirements',
      label: 'Requirements & Essays',
      content: (
        <div className="space-y-5">
          <DetailInfoCard title="Required Documents" fields={[]} columns={1}>
            {scholarship.requirements.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {scholarship.requirements.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <CheckCircle2
                      size={16}
                      className="shrink-0 text-primary"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {req.label}
                      </p>
                      <p className="text-xs text-slate-400">
                        {req.isCustom ? 'Custom requirement' : 'Standard'} · PDF/Image
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No required documents added yet.
              </p>
            )}
          </DetailInfoCard>

          <DetailInfoCard title="Essay Prompts" fields={[]} columns={1}>
            {scholarship.essayPrompts.length > 0 ? (
              <div className="space-y-2.5">
                {scholarship.essayPrompts.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800">
                        {item.prompt}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Max {item.maxWords} words
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <FileText size={16} className="text-slate-400" />
                No essay prompts configured.
              </div>
            )}
          </DetailInfoCard>
        </div>
      ),
    },
    {
      id: 'applicants',
      label: 'Applicants',
      content: (
        <DetailInfoCard title="Scholarship Applicants" fields={[]} columns={1}>
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-primary">
              <Users size={22} />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              No applicants yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              Submitted student applications for this scholarship program will appear here once students start applying.
            </p>
          </div>
        </DetailInfoCard>
      ),
    },
  ];

  return (
    <DetailPageLayout
      backLabel="Back to My Scholarships"
      onBack={() => navigate('/provider/programs')}
    >
      <div className="space-y-5">
        {/* Horizontal Program Header Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-primary">
                <Award size={26} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {scholarship.title}
                  </h1>
                  <StatusBadge label={badge.label} tone={badge.tone} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {scholarship.yearLevel === 'ANY'
                    ? 'All Year Levels · Nationwide'
                    : `${scholarship.yearLevel} · Nationwide`}
                  {scholarship.slotsAvailable !== null &&
                    ` · ${scholarship.slotsAvailable.toLocaleString()} slots`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => navigate(`/provider/programs/${scholarship.id}/edit`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                <Edit3 size={15} />
                Edit
              </button>

              {upperStatus !== 'CLOSED' ? (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setIsCloseConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-60"
                >
                  <XCircle size={15} />
                  Close
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => handleStatusChange('PUBLISHED')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
                >
                  <PlayCircle size={15} />
                  Reopen
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Tabs & Details Below */}
        <DetailTabs tabs={tabs} />
      </div>

      <ConfirmModal
        open={isCloseConfirmOpen}
        title="Close Scholarship Program"
        message={`Are you sure you want to close "${scholarship.title}"? Students will no longer be able to submit new applications.`}
        confirmLabel="Close Program"
        variant="danger"
        isConfirming={isProcessing}
        onConfirm={() => handleStatusChange('CLOSED')}
        onClose={() => setIsCloseConfirmOpen(false)}
      />

      <FeedbackModal
        open={feedback.open}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        onClose={() => {
          const shouldRedirect = feedback.redirectOnClose;
          setFeedback((prev) => ({ ...prev, open: false }));
          if (shouldRedirect) {
            navigate('/provider/programs');
          }
        }}
      />
    </DetailPageLayout>
  );
};

export default ProviderScholarshipDetailsPage;
