import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  LoaderCircle,
  Lock,
  Pencil,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DetailInfoCard, {
  type DetailField,
} from '../../components/ui/DetailInfoCard';
import DataTable, {
  type DataTableColumn,
  type DataTableFilter,
} from '../../components/ui/DataTable';
import ImagePreviewModal from '../../components/ui/ImagePreviewModal';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import DetailHeader from '../../components/ui/details/DetailHeader';
import DetailPageLayout from '../../components/ui/details/DetailPageLayout';
import DetailSkeleton from '../../components/ui/details/DetailSkeleton';
import DetailTabs, {
  type DetailTab,
} from '../../components/ui/details/DetailTabs';
import StatusBadge from '../../components/ui/StatusBadge';
import type { AuditLogSummaryItem } from '../../config/api/auditLog.api';
import { providerApi } from '../../config/api/provider.api';
import type {
  ProviderScholarshipSummary,
  ScholarshipResponse,
} from '../../config/api/scholarship.api';
import { API_BASE_URL } from '../../config/constants';
import EditProviderModal from './components/EditProviderModal';
import LockProviderModal from './components/LockProviderModal';
import {
  DOCUMENT_TYPES,
  ORGANIZATION_TYPES,
  type ProviderCreatePayload,
  type ProviderDetail,
  type ProviderDocumentDetail,
  type ProviderDocumentRow,
} from './providers/provider.types';

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

interface DocumentPreviewFile {
  url: string;
  filename: string;
  mimeType: string;
}

type ProviderDetailsLoadState =
  | { providerId: string; kind: 'loaded'; provider: ProviderDetail }
  | { providerId: string; kind: 'error'; message: string };

const formatDate = (value: string) => {
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date);
};

const formatFileSize = (bytes: number | null) => {
  if (bytes === null) return null;
  if (bytes < 1024) return `${bytes} B`;
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.round(bytes / 1024)} KB`;
};

const formatPersonName = (value: string | null) =>
  value
    ?.trim()
    .toLowerCase()
    .replace(/(^|[\s'-])([a-z])/g, (_match, separator: string, letter: string) =>
      `${separator}${letter.toUpperCase()}`
    ) ?? null;

const getStatus = (status: string) => {
  switch (status) {
    case 'ACTIVE':
      return { label: 'Active', tone: 'success' as const };
    case 'LOCK':
      return { label: 'Locked', tone: 'danger' as const };
    case 'INACTIVE':
      return { label: 'Disabled', tone: 'warning' as const };
    case 'PENDING':
      return { label: 'Pending', tone: 'neutral' as const };
    default:
      return { label: status, tone: 'neutral' as const };
  }
};

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || 'PR';

const getWebsiteValue = (website: string | null) => {
  if (!website) return null;

  try {
    const url = new URL(website);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return website;
    return (
      <a
        href={url.href}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-primary underline-offset-2 hover:underline"
      >
        {website}
      </a>
    );
  } catch {
    return website;
  }
};

/** Admin detail view for a provider's profile, documents, scholarships, and activity logs. */
const ProviderDetailsPage = () => {
  const navigate = useNavigate();
  const { providerId = '' } = useParams();
  const [loadState, setLoadState] = useState<ProviderDetailsLoadState | null>(
    null
  );
  const [failedLogoKey, setFailedLogoKey] = useState('');
  const [isLogoPreviewOpen, setIsLogoPreviewOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [actionError, setActionError] = useState('');
  const [feedback, setFeedback] = useState<{
    variant: FeedbackVariant;
    title: string;
    message: string;
  } | null>(null);
  const [documentAction, setDocumentAction] = useState<{
    id: number;
    action: 'view' | 'download';
  } | null>(null);
  const [documentError, setDocumentError] = useState('');
  const [documentPreview, setDocumentPreview] =
    useState<DocumentPreviewFile | null>(null);
  const [scholarships, setScholarships] = useState<
    ProviderScholarshipSummary[]
  >([]);
  const [selectedScholarship, setSelectedScholarship] =
    useState<ProviderScholarshipSummary | null>(null);
  const [scholarshipDetail, setScholarshipDetail] =
    useState<ScholarshipResponse | null>(null);
  const [isLoadingScholarshipDetail, setIsLoadingScholarshipDetail] =
    useState(false);
  const [activityLogs, setActivityLogs] = useState<AuditLogSummaryItem[]>([]);
  const parsedProviderId = Number(providerId);
  const isValidProviderId =
    Number.isSafeInteger(parsedProviderId) && parsedProviderId > 0;
  const currentLoadState =
    loadState?.providerId === providerId ? loadState : null;
  const provider =
    currentLoadState?.kind === 'loaded' ? currentLoadState.provider : null;
  const errorMessage =
    currentLoadState?.kind === 'error' ? currentLoadState.message : null;
  const isLoading = isValidProviderId && currentLoadState === null;

  useEffect(() => {
    if (!isValidProviderId) return;

    let cancelled = false;
    void providerApi
      .getScholarships(parsedProviderId)
      .then((res) => {
        if (!cancelled && res.data) {
          setScholarships(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) setScholarships([]);
      });

    void providerApi
      .getActivity(parsedProviderId)
      .then((res) => {
        if (!cancelled && res.data) {
          setActivityLogs(res.data);
        }
      })
      .catch(() => {
        if (!cancelled) setActivityLogs([]);
      });

    void providerApi
      .getById(parsedProviderId)
      .then((response) => {
        if (cancelled) return;
        if (!response.data) {
          setLoadState({
            providerId,
            kind: 'error',
            message: 'Provider details are not available.',
          });
          return;
        }
        setLoadState({
          providerId,
          kind: 'loaded',
          provider: response.data,
        });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadState({
          providerId,
          kind: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load provider details. Please try again.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isValidProviderId, parsedProviderId, providerId]);

  useEffect(() => {
    if (!documentPreview) return;
    return () => URL.revokeObjectURL(documentPreview.url);
  }, [documentPreview]);

  useEffect(() => {
    if (!documentPreview) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    document.getElementById('close-provider-document-preview')?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDocumentPreview(null);
        return;
      }

      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        document.querySelectorAll<HTMLElement>(
          '#provider-document-preview button:not([disabled]), #provider-document-preview a[href], #provider-document-preview iframe'
        )
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [documentPreview]);

  const onBack = () => navigate('/admin/providers');

  const saveProvider = async (
    payload: ProviderCreatePayload,
    logoFile: File | null,
    newDocuments: ProviderDocumentRow[],
    removedDocumentIds: number[]
  ) => {
    const response = await providerApi.update(parsedProviderId, payload);
    if (!response.data) {
      throw new Error('The server did not return the updated provider details.');
    }

    if (logoFile) {
      await providerApi.uploadLogo(parsedProviderId, logoFile);
    }

    for (const docId of removedDocumentIds) {
      await providerApi.deleteDocument(parsedProviderId, docId);
    }

    for (const doc of newDocuments) {
      if (doc.file && doc.docType) {
        await providerApi.uploadDocument(parsedProviderId, doc);
      }
    }

    const refreshed = await providerApi.getById(parsedProviderId);
    setFailedLogoKey('');
    setLoadState({
      providerId,
      kind: 'loaded',
      provider: refreshed.data ?? response.data,
    });
    setFeedback({
      variant: 'success',
      title: 'Provider Updated',
      message: 'Provider account details have been updated successfully.',
    });
  };

  const handleLockConfirm = async (payload: {
    lockUntil?: string;
    remarks?: string;
  }) => {
    if (!provider) return;

    setIsUpdatingStatus(true);
    setActionError('');
    try {
      const response = await providerApi.lock(provider.userId, payload);
      if (!response.data) {
        throw new Error('The server did not return the updated account status.');
      }
      setLoadState({ providerId, kind: 'loaded', provider: response.data });
      setIsLockModalOpen(false);
      setFeedback({
        variant: 'success',
        title: 'Account Locked',
        message: payload.lockUntil
          ? `${provider.organizationName} has been locked until ${new Date(payload.lockUntil).toLocaleString()}.`
          : `${provider.organizationName} has been locked.`,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to lock the provider account.';
      setIsLockModalOpen(false);
      setFeedback({
        variant: 'error',
        title: 'Lock Failed',
        message,
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleRestoreAccount = async () => {
    if (!provider) return;

    setIsUpdatingStatus(true);
    setActionError('');
    try {
      const response = await providerApi.restore(provider.userId);
      if (!response.data) {
        throw new Error('The server did not return the updated account status.');
      }
      setLoadState({ providerId, kind: 'loaded', provider: response.data });
      setFeedback({
        variant: 'success',
        title: 'Account Restored',
        message: `${provider.organizationName} is now active again.`,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to restore the provider account.';
      setFeedback({
        variant: 'error',
        title: 'Restore Failed',
        message,
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDocumentAction = async (
    document: ProviderDocumentDetail,
    action: 'view' | 'download'
  ) => {
    if (!provider) return;

    setDocumentAction({ id: document.id, action });
    setDocumentError('');
    try {
      const file = await providerApi.downloadDocument(
        provider.userId,
        document.id
      );
      const url = URL.createObjectURL(file);
      if (action === 'view') {
        setDocumentPreview({
          url,
          filename: document.originalFilename,
          mimeType: file.type || document.mimeType || '',
        });
        return;
      }

      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.originalFilename || 'supporting-document';
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDocumentError(
        error instanceof Error
          ? error.message
          : `Unable to ${action} ${document.originalFilename}.`
      );
    } finally {
      setDocumentAction(null);
    }
  };

  if (isLoading) {
    return (
      <DetailSkeleton
        backLabel="Back to Provider Accounts"
        onBack={onBack}
        tabCount={3}
        infoCardCount={4}
      />
    );
  }

  if (!isValidProviderId || errorMessage || !provider) {
    const message = !isValidProviderId
      ? 'The provider ID in this page URL is invalid.'
      : errorMessage ?? 'Provider details are not available.';

    return (
      <DetailPageLayout backLabel="Back to Provider Accounts" onBack={onBack}>
        <div
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700"
          role="alert"
        >
          <p>{message}</p>
        </div>
      </DetailPageLayout>
    );
  }

  const organizationType =
    ORGANIZATION_TYPES.find(
      (item) => item.value === provider.organizationType
    )?.label ?? provider.organizationType;
  const status = getStatus(provider.accountStatus);
  const logoKey = `${provider.userId}:${provider.logoUrl}`;
  const logo = provider.logoUrl && failedLogoKey !== logoKey ? (
    <button
      type="button"
      onClick={() => setIsLogoPreviewOpen(true)}
      aria-label={`View full-size ${provider.organizationName} logo`}
      title="Click to enlarge"
      className="shrink-0 cursor-zoom-in rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
    >
      <img
        src={`${API_ORIGIN}${provider.logoUrl}`}
        alt={`${provider.organizationName} logo`}
        onError={() => setFailedLogoKey(logoKey)}
        className="h-24 w-24 rounded-full border border-slate-200 bg-white object-cover transition-transform hover:scale-[1.03] lg:h-28 lg:w-28"
      />
    </button>
  ) : (
    <div
      aria-hidden="true"
      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-xl font-bold text-primary lg:h-28 lg:w-28"
    >
      {getInitials(provider.organizationName)}
    </div>
  );

  const organizationFields: DetailField[] = [
    { label: 'Organization type', value: organizationType },
    { label: 'Parent agency', value: provider.parentAgency },
    { label: 'Registration number', value: provider.registrationNo },
    { label: 'Tax identification number', value: provider.tin },
    { label: 'Website', value: getWebsiteValue(provider.website) },
  ];
  const contactFields: DetailField[] = [
    {
      label: 'Representative',
      value: formatPersonName(provider.representativeName),
    },
    { label: 'Designation', value: formatPersonName(provider.designation) },
    { label: 'Email', value: provider.email },
    { label: 'Contact phone', value: provider.contactPhone },
    { label: 'Account created', value: formatDate(provider.createdAt) },
    {
      label: 'Complete address',
      value:
        [
          provider.street,
          provider.barangay ? `Barangay ${provider.barangay}` : null,
          provider.city,
          provider.province,
          provider.zipCode,
        ]
          .filter((part): part is string => Boolean(part?.trim()))
          .join(', ') || null,
    },
    { label: 'PSGC code', value: provider.psgcCode },
  ];

  const documentsContent: ReactNode = (
    <DetailInfoCard
      title="Supporting Documents"
      fields={[]}
    >
      <div className="space-y-3">
        {documentError && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {documentError}
          </p>
        )}
        <p className="text-xs text-slate-500">
          {provider.documents.length}{' '}
          {provider.documents.length === 1 ? 'file' : 'files'}
        </p>
        {provider.documents.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-sm text-slate-500">
            No supporting documents uploaded yet.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {provider.documents.map((document) => {
              const documentType =
                DOCUMENT_TYPES.find(
                  (item) => item.value === document.docType
                )?.label ?? document.docType;
              const fileSize = formatFileSize(document.fileSizeBytes);

              return (
                <li
                  key={document.id}
                  className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300"
                >
                  <div className="min-w-0">
                    <p
                      title={document.originalFilename}
                      className="truncate text-sm font-semibold text-slate-800"
                    >
                      {document.originalFilename}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {documentType}
                      {fileSize ? ` · ${fileSize}` : ''}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Uploaded {formatDate(document.uploadedAt)}
                      {document.expiresAt
                        ? ` · Expires ${formatDate(document.expiresAt)}`
                        : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => void handleDocumentAction(document, 'view')}
                      disabled={documentAction !== null}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {documentAction?.id === document.id &&
                      documentAction.action === 'view' ? (
                        <LoaderCircle
                          size={13}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Eye size={13} aria-hidden="true" />
                      )}
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleDocumentAction(document, 'download')
                      }
                      disabled={documentAction !== null}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {documentAction?.id === document.id &&
                      documentAction.action === 'download' ? (
                        <LoaderCircle
                          size={13}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Download size={13} aria-hidden="true" />
                      )}
                      Download
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DetailInfoCard>
  );

  const overviewContent = (
    <div className="space-y-5">
      <DetailInfoCard
        title="Organization Information"
        fields={organizationFields}
        columns={2}
      />
      <DetailInfoCard title="Description" fields={[]} columns={1}>
        <p className="whitespace-pre-wrap break-words text-base leading-7 text-slate-700">
          {provider.description || 'No description provided.'}
        </p>
      </DetailInfoCard>
      <DetailInfoCard
        title="Primary Contact & Address"
        fields={contactFields}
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
      emptyMessage="No audit log activity recorded for this provider yet."
    />
  );

  const handleOpenScholarshipDetails = (row: ProviderScholarshipSummary) => {
    setSelectedScholarship(row);
    setScholarshipDetail(null);
    setIsLoadingScholarshipDetail(true);
    void providerApi
      .getScholarshipDetails(parsedProviderId, row.id)
      .then((res) => {
        if (res.data) setScholarshipDetail(res.data);
      })
      .catch(() => {})
      .finally(() => setIsLoadingScholarshipDetail(false));
  };

  const scholarshipFilters: DataTableFilter<ProviderScholarshipSummary>[] = [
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
  ];

  const scholarshipColumns: DataTableColumn<ProviderScholarshipSummary>[] = [
    {
      key: 'program',
      header: 'Program',
      className: 'min-w-[240px]',
      render: (row) => (
        <div className="min-w-0 py-1">
          <button
            type="button"
            onClick={() => handleOpenScholarshipDetails(row)}
            className="block truncate text-left text-sm font-semibold text-slate-900 transition-colors hover:text-primary"
          >
            {row.title}
          </button>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {row.yearLevel === 'ANY' ? 'All Levels' : row.yearLevel}
            {row.targetCourses.length > 0
              ? ` · ${row.targetCourses.length} course(s)`
              : ' · All Courses'}
          </p>
        </div>
      ),
    },
    {
      key: 'slots',
      header: 'Slots',
      render: (row) => (
        <span className="text-sm tabular-nums text-slate-700">
          <span className="font-semibold text-slate-900">
            {row.filledSlots}
          </span>
          <span className="text-slate-400">
            /{row.slotsAvailable ?? '—'}
          </span>
        </span>
      ),
    },
    {
      key: 'applicants',
      header: 'Applicants',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums text-slate-800">
          <Users size={15} className="text-slate-400" />
          {row.applicantCount}
        </span>
      ),
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (row) => (
        <span className="text-sm text-slate-600">
          {row.applicationEnd ? formatDate(row.applicationEnd) : 'Open'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        const upper = row.status.toUpperCase();
        const tone =
          upper === 'PUBLISHED'
            ? 'success'
            : upper === 'CLOSED'
              ? 'danger'
              : 'neutral';
        const label =
          upper === 'PUBLISHED'
            ? 'Published'
            : upper === 'CLOSED'
              ? 'Closed'
              : 'Draft';
        return <StatusBadge label={label} tone={tone} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleOpenScholarshipDetails(row)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-primary"
        >
          <Eye size={13} />
          View Details
        </button>
      ),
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
      searchPlaceholder="Search scholarship title..."
      searchFilter={(row, q) => row.title.toLowerCase().includes(q)}
      pageSize={6}
      emptyMessage="This provider has not created any scholarship programs yet."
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
      id: 'documents',
      label: `Documents (${provider.documents.length})`,
      content: documentsContent,
    },
    {
      id: 'activity',
      label: `Activity (${activityLogs.length})`,
      content: activityContent,
    },
  ];
  const statusActionLabel =
    provider.accountStatus === 'ACTIVE'
      ? 'Lock account'
      : provider.accountStatus === 'LOCK'
        ? 'Unlock account'
        : 'Restore account';

  return (
    <>
      <DetailPageLayout
        backLabel="Back to Provider Accounts"
        onBack={onBack}
        header={
          <DetailHeader
            name={provider.organizationName}
            avatar={logo}
            status={<StatusBadge label={status.label} tone={status.tone} />}
            actions={
              <>
                {actionError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                  >
                    {actionError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <Pencil size={13} aria-hidden="true" />
                  Edit provider
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (provider.accountStatus === 'ACTIVE') {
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
                  ) : provider.accountStatus === 'ACTIVE' ? (
                    <Lock size={13} aria-hidden="true" />
                  ) : (
                    <Unlock size={13} aria-hidden="true" />
                  )}
                  {isUpdatingStatus ? 'Updating…' : statusActionLabel}
                </button>
              </>
            }
          />
        }
      >
        <DetailTabs tabs={tabs} ariaLabel="Provider details" />
      </DetailPageLayout>
      {provider.logoUrl && failedLogoKey !== logoKey && (
        <ImagePreviewModal
          open={isLogoPreviewOpen}
          src={`${API_ORIGIN}${provider.logoUrl}`}
          alt={`${provider.organizationName} logo`}
          onClose={() => setIsLogoPreviewOpen(false)}
        />
      )}
      {isEditOpen && (
        <EditProviderModal
          provider={provider}
          onClose={() => setIsEditOpen(false)}
          onSave={saveProvider}
        />
      )}
      <LockProviderModal
        open={isLockModalOpen}
        organizationName={provider.organizationName}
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
      {documentPreview && (
        <div
          id="provider-document-preview"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${documentPreview.filename}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDocumentPreview(null);
          }}
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-4 py-3 sm:px-5">
              <h2 className="min-w-0 break-words text-sm font-semibold text-slate-800">
                {documentPreview.filename}
              </h2>
              <button
                id="close-provider-document-preview"
                type="button"
                onClick={() => setDocumentPreview(null)}
                aria-label="Close document preview"
                className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span aria-hidden="true">×</span>
              </button>
            </header>
            <div className="flex min-h-[50vh] flex-1 items-center justify-center overflow-auto bg-slate-100 p-3">
              {documentPreview.mimeType.startsWith('image/') ? (
                <img
                  src={documentPreview.url}
                  alt={documentPreview.filename}
                  className="max-h-[78vh] max-w-full object-contain"
                />
              ) : documentPreview.mimeType === 'application/pdf' ? (
                <iframe
                  src={documentPreview.url}
                  title={documentPreview.filename}
                  className="h-[78vh] w-full rounded-md bg-white"
                />
              ) : (
                <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    Preview is not available for this file type.
                  </p>
                  <a
                    href={documentPreview.url}
                    download={documentPreview.filename}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                  >
                    <Download size={15} aria-hidden="true" />
                    Download file
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Read-Only Scholarship Details Modal */}
      {selectedScholarship && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          onClick={() => {
            setSelectedScholarship(null);
            setScholarshipDetail(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-primary">
                  <Award size={20} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-lg font-bold tracking-tight text-slate-900">
                      {selectedScholarship.title}
                    </h2>
                    <StatusBadge
                      label={
                        selectedScholarship.status.toUpperCase() === 'PUBLISHED'
                          ? 'Published'
                          : selectedScholarship.status.toUpperCase() === 'CLOSED'
                            ? 'Closed'
                            : 'Draft'
                      }
                      tone={
                        selectedScholarship.status.toUpperCase() === 'PUBLISHED'
                          ? 'success'
                          : selectedScholarship.status.toUpperCase() === 'CLOSED'
                            ? 'danger'
                            : 'neutral'
                      }
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedScholarship.yearLevel === 'ANY'
                      ? 'All Year Levels'
                      : selectedScholarship.yearLevel}{' '}
                    · Nationwide · {selectedScholarship.filledSlots}/
                    {selectedScholarship.slotsAvailable ?? '—'} slots ·{' '}
                    {selectedScholarship.applicantCount} applicants
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedScholarship(null);
                  setScholarshipDetail(null);
                }}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto bg-white px-6 py-5">
              {isLoadingScholarshipDetail ? (
                <div className="flex items-center justify-center py-14 text-sm text-slate-500">
                  <LoaderCircle size={17} className="mr-2 animate-spin text-primary" />
                  Loading scholarship details...
                </div>
              ) : scholarshipDetail ? (
                <div className="divide-y divide-slate-100">
                  {/* Benefits & Schedule */}
                  <section className="pb-5">
                    <h3 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                      Benefits &amp; Schedule
                    </h3>
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Monthly Allowance
                        </dt>
                        <dd className="mt-1 text-sm font-bold text-primary">
                          {scholarshipDetail.monthlyAllowance !== null
                            ? `₱${scholarshipDetail.monthlyAllowance.toLocaleString()}`
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Tuition Subsidy
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {scholarshipDetail.tuitionSubsidy !== null
                            ? `₱${scholarshipDetail.tuitionSubsidy.toLocaleString()}`
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Book Allowance
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {scholarshipDetail.bookAllowance !== null
                            ? `₱${scholarshipDetail.bookAllowance.toLocaleString()}`
                            : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Application Period
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {scholarshipDetail.applicationStart
                            ? formatDate(scholarshipDetail.applicationStart)
                            : 'Immediate'}{' '}
                          –{' '}
                          {scholarshipDetail.applicationEnd
                            ? formatDate(scholarshipDetail.applicationEnd)
                            : 'Open'}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {/* Eligibility Criteria */}
                  <section className="py-5">
                    <h3 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                      Eligibility Criteria
                    </h3>
                    <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Minimum GWA
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {scholarshipDetail.enforceMinGwa
                            ? `Enforced (${scholarshipDetail.minGwa?.toFixed(2) ?? '—'})`
                            : 'Not enforced'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Max Household Income
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {scholarshipDetail.maxHouseholdIncome !== null
                            ? `₱${scholarshipDetail.maxHouseholdIncome.toLocaleString()}`
                            : 'No limit'}
                        </dd>
                      </div>
                      <div className="sm:col-span-2">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Target Courses
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-slate-900">
                          {scholarshipDetail.targetCourses.length > 0
                            ? scholarshipDetail.targetCourses.join(', ')
                            : 'All Accredited Programs'}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {/* Program Description */}
                  {scholarshipDetail.description && (
                    <section className="py-5">
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Program Description
                      </h3>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {scholarshipDetail.description}
                      </p>
                    </section>
                  )}

                  {/* Requirements & Essay Prompts */}
                  <section className="grid grid-cols-1 gap-6 pt-5 sm:grid-cols-2">
                    <div>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Requirements ({scholarshipDetail.requirements.length})
                      </h3>
                      {scholarshipDetail.requirements.length === 0 ? (
                        <p className="text-sm text-slate-400">
                          No extra requirements.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {scholarshipDetail.requirements.map((req) => (
                            <li
                              key={req.id}
                              className="flex items-center gap-2 text-sm text-slate-700"
                            >
                              <CheckCircle2
                                size={15}
                                className="shrink-0 text-emerald-600"
                              />
                              <span>{req.label}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Essay Prompts ({scholarshipDetail.essayPrompts.length})
                      </h3>
                      {scholarshipDetail.essayPrompts.length === 0 ? (
                        <p className="text-sm text-slate-400">
                          No essay prompts.
                        </p>
                      ) : (
                        <ol className="space-y-2">
                          {scholarshipDetail.essayPrompts.map((p, idx) => (
                            <li
                              key={p.id}
                              className="flex items-start gap-2 text-sm text-slate-700"
                            >
                              <FileText
                                size={15}
                                className="mt-0.5 shrink-0 text-primary"
                              />
                              <span>
                                <span className="font-semibold text-slate-900">
                                  {idx + 1}.
                                </span>{' '}
                                {p.prompt}
                              </span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </section>
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-slate-400">
                  Unable to load scholarship details.
                </p>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-white px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedScholarship(null);
                  setScholarshipDetail(null);
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProviderDetailsPage;
