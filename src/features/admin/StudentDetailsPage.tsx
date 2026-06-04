import { useEffect, useState } from 'react';
import { LoaderCircle, Lock, Unlock } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import DetailInfoCard, {
  type DetailField,
} from '../../components/ui/DetailInfoCard';
import DataTable, {
  type DataTableColumn,
  type DataTableFilter,
} from '../../components/ui/DataTable';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import ImagePreviewModal from '../../components/ui/ImagePreviewModal';
import DetailHeader from '../../components/ui/details/DetailHeader';
import DetailPageLayout from '../../components/ui/details/DetailPageLayout';
import DetailSkeleton from '../../components/ui/details/DetailSkeleton';
import DetailTabs, {
  type DetailTab,
} from '../../components/ui/details/DetailTabs';
import StatusBadge from '../../components/ui/StatusBadge';
import type { AuditLogSummaryItem } from '../../config/api/auditLog.api';
import type { StudentApplicationSummary } from '../../config/api/scholarship.api';
import { studentApi, type StudentDetail } from '../../config/api/student.api';
import LockProviderModal from './components/LockProviderModal';

type StudentDetailsLoadState =
  | { studentId: string; kind: 'loaded'; student: StudentDetail }
  | { studentId: string; kind: 'error'; message: string };

const toTitleCase = (value?: string | null) =>
  value
    ?.trim()
    .replace(/\S+/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase()) ||
  null;

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || 'ST';

const formatDate = (iso: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

const formatDateTime = (iso: string | null) => {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
};

const getStatus = (
  status: string
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } => {
  switch (status) {
    case 'ACTIVE':
      return { label: 'Active', tone: 'success' };
    case 'LOCK':
      return { label: 'Locked', tone: 'danger' };
    case 'INACTIVE':
      return { label: 'Disabled', tone: 'warning' };
    case 'PENDING':
      return { label: 'Pending', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
};

/** Admin detail view for a student's profile, active scholarships, and activity logs. */
const StudentDetailsPage = () => {
  const navigate = useNavigate();
  const { studentId = '' } = useParams();
  const [loadState, setLoadState] = useState<StudentDetailsLoadState | null>(null);
  const [failedPhotoKey, setFailedPhotoKey] = useState('');
  const [isPhotoPreviewOpen, setIsPhotoPreviewOpen] = useState(false);
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: FeedbackVariant;
    title: string;
    message: string;
  } | null>(null);
  const [scholarships, setScholarships] = useState<StudentApplicationSummary[]>(
    []
  );
  const [activityLogs, setActivityLogs] = useState<AuditLogSummaryItem[]>([]);

  const parsedStudentId = Number(studentId);
  const isValidStudentId =
    Number.isSafeInteger(parsedStudentId) && parsedStudentId > 0;
  const currentLoadState =
    loadState?.studentId === studentId ? loadState : null;
  const student =
    currentLoadState?.kind === 'loaded' ? currentLoadState.student : null;
  const errorMessage =
    currentLoadState?.kind === 'error' ? currentLoadState.message : null;
  const isLoading = isValidStudentId && currentLoadState === null;

  useEffect(() => {
    if (!isValidStudentId) return;

    let cancelled = false;
    void studentApi
      .getScholarships(parsedStudentId)
      .then((res) => {
        if (!cancelled && res.data) {
          setScholarships(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) setScholarships([]);
      });

    void studentApi
      .getActivity(parsedStudentId)
      .then((res) => {
        if (!cancelled && res.data) {
          setActivityLogs(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) setActivityLogs([]);
      });

    void studentApi
      .getById(parsedStudentId)
      .then((response) => {
        if (cancelled) return;
        if (!response.data) {
          setLoadState({
            studentId,
            kind: 'error',
            message: 'Student details are not available.',
          });
          return;
        }
        setLoadState({ studentId, kind: 'loaded', student: response.data });
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadState({
          studentId,
          kind: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load student details.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isValidStudentId, parsedStudentId, studentId]);

  const onBack = () => navigate('/admin/users');

  const refreshStudent = async () => {
    const response = await studentApi.getById(parsedStudentId);
    if (response.data) {
      setLoadState({ studentId, kind: 'loaded', student: response.data });
    }
  };

  const handleLockConfirm = async (payload: {
    lockUntil?: string;
    remarks?: string;
  }) => {
    if (!student) return;

    setIsUpdatingStatus(true);
    try {
      await studentApi.lock(student.userId, payload);
      await refreshStudent();
      setIsLockModalOpen(false);
      setFeedback({
        variant: 'success',
        title: 'Account Locked',
        message: payload.lockUntil
          ? `${toTitleCase(student.fullName)} has been locked until ${new Date(payload.lockUntil).toLocaleString()}.`
          : `${toTitleCase(student.fullName)} has been locked.`,
      });
    } catch (error) {
      setIsLockModalOpen(false);
      setFeedback({
        variant: 'error',
        title: 'Lock Failed',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to lock the student account.',
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleRestoreAccount = async () => {
    if (!student) return;

    setIsUpdatingStatus(true);
    try {
      await studentApi.restore(student.userId);
      await refreshStudent();
      setFeedback({
        variant: 'success',
        title: 'Account Restored',
        message: `${toTitleCase(student.fullName)} is now active again.`,
      });
    } catch (error) {
      setFeedback({
        variant: 'error',
        title: 'Restore Failed',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to restore the student account.',
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return (
      <DetailSkeleton
        backLabel="Back to Student Accounts"
        onBack={onBack}
        tabCount={2}
        infoCardCount={2}
      />
    );
  }

  if (!isValidStudentId || errorMessage || !student) {
    const message = !isValidStudentId
      ? 'The student ID in this page URL is invalid.'
      : errorMessage ?? 'Student details are not available.';

    return (
      <DetailPageLayout backLabel="Back to Student Accounts" onBack={onBack}>
        <div
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
          role="alert"
        >
          <p>{message}</p>
        </div>
      </DetailPageLayout>
    );
  }

  const displayName = toTitleCase(student.fullName) ?? student.email;
  const status = getStatus(student.accountStatus);
  const photoKey = `${student.userId}:${student.photoUrl}`;
  const avatar =
    student.photoUrl && failedPhotoKey !== photoKey ? (
      <button
        type="button"
        onClick={() => setIsPhotoPreviewOpen(true)}
        aria-label={`View full-size ${displayName} photo`}
        title="Click to enlarge"
        className="shrink-0 cursor-zoom-in rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
      >
        <img
          src={student.photoUrl}
          alt={displayName}
          onError={() => setFailedPhotoKey(photoKey)}
          className="h-24 w-24 rounded-full border border-slate-200 bg-white object-cover transition-transform hover:scale-[1.03] lg:h-28 lg:w-28"
        />
      </button>
    ) : (
      <div
        aria-hidden="true"
        className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-xl font-bold text-primary lg:h-28 lg:w-28"
      >
        {getInitials(displayName)}
      </div>
    );

  const academicFields: DetailField[] = [
    { label: 'School', value: student.school },
    { label: 'Course / Program', value: student.course },
    { label: 'Year level', value: student.yearLevel },
    {
      label: 'GPA',
      value: student.gpa !== null && student.gpa !== undefined ? String(student.gpa) : null,
    },
  ];

  const completeAddress = [
    student.street,
    student.barangay ? `Barangay ${student.barangay}` : null,
    student.city,
    student.province,
    student.zipCode,
  ]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(', ');

  const personalFields: DetailField[] = [
    { label: 'Full name', value: displayName },
    { label: 'Birthdate', value: formatDate(student.birthdate) },
    { label: 'Email', value: student.email },
    { label: 'Contact number', value: student.contactNo },
    {
      label: 'Login method',
      value:
        student.loginMethod === 'GOOGLE'
          ? 'Continue with Google'
          : 'Manual Login',
    },
    { label: 'Account created', value: formatDate(student.createdAt) },
    { label: 'Last active', value: formatDateTime(student.lastLoginAt) },
    { label: 'Complete address', value: completeAddress || null },
  ];

  const overviewContent = (
    <div className="space-y-5">
      <DetailInfoCard
        title="Academic Information"
        fields={academicFields}
        columns={2}
      />
      <DetailInfoCard
        title="Personal & Contact Information"
        fields={personalFields}
        columns={2}
      />
    </div>
  );

  const formatActionLabel = (action: string) =>
    action
      .toLowerCase()
      .split('_')
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');

  const activityColumns: DataTableColumn<AuditLogSummaryItem>[] = [
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {formatActionLabel(row.action)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {row.entityType}
            {row.entityId !== null ? ` #${row.entityId}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'performedBy',
      header: 'Performed By',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-800">
            {row.performedBy}
          </p>
          {row.performedByEmail && (
            <p className="mt-0.5 text-xs text-slate-400">
              {row.performedByEmail}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (row) => (
        <span className="text-sm text-slate-600">{row.remarks || '—'}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Timestamp',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-500">
          {new Date(row.createdAt).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </span>
      ),
    },
  ];

  const activityContent = (
    <DataTable
      data={activityLogs}
      columns={activityColumns}
      rowKey={(row) => row.id}
      searchPlaceholder="Search action or remarks..."
      searchFilter={(row, q) =>
        row.action.toLowerCase().includes(q) ||
        row.performedBy.toLowerCase().includes(q) ||
        (row.remarks?.toLowerCase().includes(q) ?? false)
      }
      pageSize={8}
      emptyMessage="No audit log activity recorded for this student yet."
    />
  );

  const scholarshipFilters: DataTableFilter<StudentApplicationSummary>[] = [
    { key: 'ALL', label: 'All' },
    {
      key: 'APPROVED',
      label: 'Active / Approved',
      predicate: (r) => r.status.toUpperCase() === 'APPROVED',
    },
    {
      key: 'UNDER_REVIEW',
      label: 'Under Review',
      predicate: (r) => {
        const st = r.status.toUpperCase();
        return (
          st !== 'APPROVED' &&
          st !== 'REJECTED' &&
          st !== 'CLOSED' &&
          st !== 'CANCELLED'
        );
      },
    },
    {
      key: 'REJECTED',
      label: 'Rejected / Cancelled',
      predicate: (r) => {
        const st = r.status.toUpperCase();
        return st === 'REJECTED' || st === 'CLOSED' || st === 'CANCELLED';
      },
    },
  ];

  const scholarshipColumns: DataTableColumn<StudentApplicationSummary>[] = [
    {
      key: 'program',
      header: 'Scholarship Program',
      render: (row) => (
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {row.scholarshipTitle}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">{row.referenceCode}</p>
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
      render: (row) => {
        if (row.monthlyAllowance !== null && row.monthlyAllowance !== undefined) {
          return (
            <span className="text-sm font-bold text-primary">
              ₱{row.monthlyAllowance.toLocaleString()} / mo
            </span>
          );
        }
        if (row.tuitionSubsidy !== null && row.tuitionSubsidy !== undefined) {
          return (
            <span className="text-sm font-bold text-primary">
              ₱{row.tuitionSubsidy.toLocaleString()} / sem
            </span>
          );
        }
        return <span className="text-sm text-slate-400">—</span>;
      },
    },
    {
      key: 'submittedAt',
      header: 'Date Applied',
      render: (row) => (
        <span className="text-sm text-slate-600">
          {formatDate(row.submittedAt)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => {
        const upper = row.status.toUpperCase();
        const badge =
          upper === 'APPROVED'
            ? { label: 'Approved', tone: 'success' as const }
            : upper === 'CANCELLED'
              ? { label: 'Cancelled', tone: 'danger' as const }
              : upper === 'REJECTED' || upper === 'CLOSED'
                ? { label: 'Rejected', tone: 'danger' as const }
                : { label: 'Under Review', tone: 'warning' as const };
        return <StatusBadge label={badge.label} tone={badge.tone} />;
      },
    },
  ];

  const scholarshipsContent = (
    <DataTable
      data={scholarships}
      columns={scholarshipColumns}
      rowKey={(row) => row.id}
      filters={scholarshipFilters}
      filterVariant="tabs"
      showFilterCount
      searchPlaceholder="Search scholarship or provider..."
      searchFilter={(row, q) =>
        row.scholarshipTitle.toLowerCase().includes(q) ||
        row.providerName.toLowerCase().includes(q) ||
        row.referenceCode.toLowerCase().includes(q)
      }
      pageSize={6}
      emptyMessage="This student has no scholarship applications yet."
    />
  );

  const tabs: DetailTab[] = [
    { id: 'overview', label: 'Overview', content: overviewContent },
    {
      id: 'scholarships',
      label: `Scholarships (${scholarships.length})`,
      content: scholarshipsContent,
    },
    {
      id: 'activity',
      label: `Activity (${activityLogs.length})`,
      content: activityContent,
    },
  ];

  const statusActionLabel =
    student.accountStatus === 'ACTIVE'
      ? 'Lock account'
      : student.accountStatus === 'LOCK'
        ? 'Unlock account'
        : 'Restore account';

  return (
    <>
      <DetailPageLayout
        backLabel="Back to Student Accounts"
        onBack={onBack}
        header={
          <DetailHeader
            name={displayName}
            avatar={avatar}
            status={<StatusBadge label={status.label} tone={status.tone} />}
            actions={
              <button
                type="button"
                onClick={() => {
                  if (student.accountStatus === 'ACTIVE') {
                    setIsLockModalOpen(true);
                  } else {
                    void handleRestoreAccount();
                  }
                }}
                disabled={isUpdatingStatus}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUpdatingStatus ? (
                  <LoaderCircle
                    size={13}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : student.accountStatus === 'ACTIVE' ? (
                  <Lock size={13} aria-hidden="true" />
                ) : (
                  <Unlock size={13} aria-hidden="true" />
                )}
                {isUpdatingStatus ? 'Updating…' : statusActionLabel}
              </button>
            }
          />
        }
      >
        <DetailTabs tabs={tabs} ariaLabel="Student details" />
      </DetailPageLayout>

      {student.photoUrl && failedPhotoKey !== photoKey && (
        <ImagePreviewModal
          open={isPhotoPreviewOpen}
          src={student.photoUrl}
          alt={displayName}
          onClose={() => setIsPhotoPreviewOpen(false)}
        />
      )}

      <LockProviderModal
        open={isLockModalOpen}
        organizationName={displayName}
        isSubmitting={isUpdatingStatus}
        onClose={() => setIsLockModalOpen(false)}
        onConfirm={handleLockConfirm}
      />

      <FeedbackModal
        open={Boolean(feedback)}
        variant={feedback?.variant ?? 'success'}
        title={feedback?.title ?? ''}
        message={feedback?.message ?? ''}
        onClose={() => setFeedback(null)}
      />
    </>
  );
};

export default StudentDetailsPage;
