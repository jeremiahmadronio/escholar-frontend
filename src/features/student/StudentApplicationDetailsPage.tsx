import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  Download,
  FileText,
  LoaderCircle,
  Mail,
  MessageSquare,
  Phone,
  Send,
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
import ChatAvatar from '../../components/ui/ChatAvatar';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import {
  studentScholarshipApi,
  type ApplicationMessageItem,
  type StudentApplicationDetail,
} from '../../config/api/scholarship.api';

const formatDate = (iso: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
};

const formatCurrency = (val: number | null) => {
  if (val === null || val === undefined) return '—';
  return `₱${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

/** Student detail view of an application's status, documents, grant contact form, and provider chat. */
const StudentApplicationDetailsPage = () => {
  const navigate = useNavigate();
  const { applicationId } = useParams<{ applicationId: string }>();

  const parsedId = Number(applicationId);
  const isValidId = Number.isInteger(parsedId) && parsedId > 0;

  const [application, setApplication] =
    useState<StudentApplicationDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [downloadingDocId, setDownloadingDocId] = useState<number | null>(null);

  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [contactNumber, setContactNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactNotes, setContactNotes] = useState('');
  const [isSavingContact, setIsSavingContact] = useState(false);

  const [messages, setMessages] = useState<ApplicationMessageItem[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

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

  const fetchDetails = useCallback(async () => {
    if (!isValidId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = await studentScholarshipApi.getMyApplicationDetails(parsedId);
      if (res.data) {
        setApplication(res.data);
        setContactNumber(
          res.data.scholarContactNumber || res.data.profileContactNo || ''
        );
        setContactEmail(
          res.data.scholarContactChannel || res.data.studentEmail || ''
        );
        setContactNotes(res.data.scholarContactNotes || '');
        if (res.data.status.toUpperCase() === 'APPROVED') {
          setIsLoadingMessages(true);
          studentScholarshipApi
            .listMessages(parsedId)
            .then((msgRes) => {
              if (msgRes.data) setMessages(msgRes.data);
            })
            .catch(() => {})
            .finally(() => setIsLoadingMessages(false));
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to load application details.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isValidId, parsedId]);

  useEffect(() => {
    void fetchDetails();
  }, [fetchDetails]);

  const handleOpenDocument = async (
    appId: number,
    documentId: number,
    filename: string
  ) => {
    setDownloadingDocId(documentId);
    try {
      const blob = await studentScholarshipApi.getMyApplicationDocumentBlob(
        appId,
        documentId
      );
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (!win) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Unable to Open Document',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to load the uploaded document.',
      });
    } finally {
      setDownloadingDocId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!application) return;
    setIsCancelling(true);
    try {
      await studentScholarshipApi.cancelMyApplication(application.id);
      setIsCancelConfirmOpen(false);
      await fetchDetails();
      setFeedback({
        open: true,
        variant: 'success',
        title: 'Application Cancelled',
        message: `Your application for "${application.scholarshipTitle}" has been cancelled.`,
      });
    } catch (err) {
      setIsCancelConfirmOpen(false);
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

  const handleSubmitContactInfo = async () => {
    if (!application || !contactNumber.trim()) return;
    setIsSavingContact(true);
    try {
      await studentScholarshipApi.submitContactInfo(application.id, {
        contactNumber: contactNumber.trim(),
        preferredChannel: contactEmail.trim() || undefined,
        notes: contactNotes.trim() || undefined,
      });
      await fetchDetails();
      setFeedback({
        open: true,
        variant: 'success',
        title: 'Contact Info Saved',
        message:
          'Your contact details have been saved and shared with the provider.',
      });
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Save Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to save contact information.',
      });
    } finally {
      setIsSavingContact(false);
    }
  };

  const handleSendMessage = async () => {
    if (!application || !messageInput.trim()) return;
    setIsSendingMessage(true);
    try {
      const res = await studentScholarshipApi.sendMessage(
        application.id,
        messageInput.trim()
      );
      if (res.data) {
        setMessages((prev) => [...prev, res.data!]);
      }
      setMessageInput('');
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Message Failed',
        message:
          err instanceof Error ? err.message : 'Unable to send message.',
      });
    } finally {
      setIsSendingMessage(false);
    }
  };

  if (!isValidId) {
    return (
      <DetailPageLayout
        backLabel="Back to My Applications"
        onBack={() => navigate('/student/applications')}
      >
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          Invalid application ID.
        </div>
      </DetailPageLayout>
    );
  }

  if (isLoading) {
    return (
      <DetailSkeleton
        backLabel="Back to My Applications"
        onBack={() => navigate('/student/applications')}
      />
    );
  }

  if (errorMessage || !application) {
    return (
      <DetailPageLayout
        backLabel="Back to My Applications"
        onBack={() => navigate('/student/applications')}
      >
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {errorMessage || 'Application not found.'}
        </div>
      </DetailPageLayout>
    );
  }

  const badge = getStatusBadgeProps(application.status);
  const isApproved = application.status.toUpperCase() === 'APPROVED';

  const applicationFields: DetailField[] = [
    { label: 'Reference Code', value: application.referenceCode },
    { label: 'Provider Agency', value: application.providerName },
    {
      label: 'Monthly Allowance',
      value: formatCurrency(application.monthlyAllowance),
    },
    {
      label: 'Tuition Subsidy',
      value: formatCurrency(application.tuitionSubsidy),
    },
    {
      label: 'Book Allowance',
      value: formatCurrency(application.bookAllowance),
    },
    { label: 'Date Applied', value: formatDate(application.submittedAt) },
    {
      label: 'Application Deadline',
      value: application.applicationEnd
        ? formatDate(application.applicationEnd)
        : 'Open',
    },
    { label: 'Reviewed On', value: formatDate(application.reviewedAt) },
  ];

  const academicFields: DetailField[] = [
    { label: 'Applicant Name (TOR)', value: application.extractedName || '—' },
    {
      label: 'Extracted GWA',
      value:
        application.extractedGwa !== null &&
        application.extractedGwa !== undefined
          ? `${application.extractedGwa.toFixed(2)}${
              application.studentGwa !== null &&
              application.studentGwa !== undefined
                ? ` (Profile: ${application.studentGwa.toFixed(2)})`
                : ''
            }`
          : '—',
    },
    {
      label: 'TOR Verification',
      value:
        application.matchPriority === 'FULL_MATCH'
          ? 'Full Match'
          : 'Needs Review',
    },
    { label: 'Year Level', value: application.extractedYearLevel || '—' },
    { label: 'School', value: application.extractedSchool || '—' },
    { label: 'Course', value: application.extractedCourse || '—' },
  ];

  const tabs: DetailTab[] = [
    {
      id: 'overview',
      label: 'Overview',
      content: (
        <div className="space-y-5">
          <DetailInfoCard
            title="Application Information"
            fields={applicationFields}
            columns={2}
          >
            {application.reviewRemarks && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Provider Feedback
                </p>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {application.reviewRemarks}
                </p>
              </div>
            )}
          </DetailInfoCard>

          <DetailInfoCard
            title="TOR & Academic Verification"
            fields={academicFields}
            columns={2}
          >
            {application.gwaCheckNotes && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Verification Notes
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {application.gwaCheckNotes}
                </p>
              </div>
            )}
          </DetailInfoCard>
        </div>
      ),
    },
    {
      id: 'documents',
      label: 'Documents & Essays',
      content: (
        <div className="space-y-5">
          <DetailInfoCard
            title={`Submitted Documents (${application.documents.length})`}
            fields={[]}
          >
            {application.documents.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {application.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText
                        size={18}
                        className="shrink-0 text-slate-400"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {doc.requirementLabel}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {doc.originalFilename} ·{' '}
                          {formatFileSize(doc.fileSizeBytes)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingDocId === doc.id}
                      onClick={() =>
                        void handleOpenDocument(
                          application.id,
                          doc.id,
                          doc.originalFilename
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                    >
                      {downloadingDocId === doc.id ? (
                        <LoaderCircle size={13} className="animate-spin" />
                      ) : (
                        <Download size={13} />
                      )}
                      View
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No documents attached.</p>
            )}
          </DetailInfoCard>

          <DetailInfoCard
            title={`Essay Responses (${application.essays.length})`}
            fields={[]}
          >
            {application.essays.length > 0 ? (
              <div className="space-y-4">
                {application.essays.map((essay) => (
                  <div
                    key={essay.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {essay.prompt}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {essay.answerText}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                No essay responses required for this program.
              </p>
            )}
          </DetailInfoCard>
        </div>
      ),
    },
  ];

  if (isApproved) {
    tabs.push({
      id: 'notice',
      label: 'Coordination Notice',
      content: (
        <DetailInfoCard title="Provider Coordination Notice" fields={[]}>
          {application.providerNotice ? (
            <div className="space-y-2">
              {application.providerNoticeSentAt && (
                <p className="text-xs font-medium text-slate-400">
                  Sent on {formatDate(application.providerNoticeSentAt)}
                </p>
              )}
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {application.providerNotice}
              </p>
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              No coordination notice has been sent by the provider yet.
            </p>
          )}
        </DetailInfoCard>
      ),
    });

    tabs.push({
      id: 'contact',
      label: 'Contact Information',
      content: (
        <DetailInfoCard
          title="Contact Information for Grant Coordination"
          fields={[]}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="scholar-contact-number"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Contact Number *
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="scholar-contact-number"
                  type="text"
                  maxLength={50}
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="e.g. +63 917 123 4567"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-sm text-slate-800 outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="scholar-contact-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Contact Email *
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="scholar-contact-email"
                  type="email"
                  maxLength={120}
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="e.g. student@email.com"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3.5 pl-10 text-sm text-slate-800 outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="scholar-contact-notes"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Notes / Availability (Optional)
              </label>
              <textarea
                id="scholar-contact-notes"
                rows={3}
                maxLength={500}
                value={contactNotes}
                onChange={(e) => setContactNotes(e.target.value)}
                placeholder="e.g. Best time to call: Weekdays 1:00 PM - 5:00 PM, or alternate Messenger name"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {application.scholarContactSubmittedAt ? (
              <p className="text-xs font-medium text-emerald-700">
                Last saved on {formatDate(application.scholarContactSubmittedAt)}
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Your provider will use these details to reach out directly.
              </p>
            )}

            <button
              type="button"
              disabled={
                isSavingContact ||
                !contactNumber.trim() ||
                !contactEmail.trim()
              }
              onClick={() => void handleSubmitContactInfo()}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {isSavingContact
                ? 'Saving...'
                : application.scholarContactSubmittedAt
                  ? 'Update Contact Info'
                  : 'Save Contact Info'}
            </button>
          </div>
        </DetailInfoCard>
      ),
    });

    tabs.push({
      id: 'messages',
      label: 'Messages',
      content: (
        <DetailInfoCard
          title={`Conversation with ${application.providerName}`}
          fields={[]}
        >
          <div className="flex flex-col">
            <div className="max-h-[380px] min-h-[220px] space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              {isLoadingMessages ? (
                <div className="flex h-44 items-center justify-center text-xs text-slate-500">
                  <LoaderCircle size={15} className="mr-2 animate-spin" />
                  Loading messages...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-44 flex-col items-center justify-center text-center text-xs text-slate-400">
                  <MessageSquare size={22} className="mb-2 text-slate-300" />
                  No messages yet. Send a message to coordinate with{' '}
                  {application.providerName}.
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderRole === 'STUDENT';
                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2.5 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {!isMine && (
                        <ChatAvatar
                          name={msg.senderName}
                          avatarUrl={msg.senderAvatarUrl}
                        />
                      )}
                      <div
                        className={`flex max-w-[78%] flex-col ${
                          isMine ? 'items-end' : 'items-start'
                        }`}
                      >
                        <span className="mb-1 text-[11px] font-medium text-slate-400">
                          {isMine ? 'You' : msg.senderName} ·{' '}
                          {new Date(msg.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </span>
                        <div
                          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                            isMine
                              ? 'rounded-br-sm bg-primary text-white'
                              : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {msg.messageText}
                        </div>
                      </div>
                      {isMine && (
                        <ChatAvatar
                          name={msg.senderName}
                          avatarUrl={msg.senderAvatarUrl}
                          isMine
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-4 flex items-end gap-2.5">
              <textarea
                rows={2}
                maxLength={2000}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendMessage();
                  }
                }}
                placeholder="Write a message to the provider..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-primary"
              />
              <button
                type="button"
                disabled={isSendingMessage || !messageInput.trim()}
                onClick={() => void handleSendMessage()}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                <Send size={14} />
                {isSendingMessage ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </DetailInfoCard>
      ),
    });
  }

  return (
    <DetailPageLayout
      backLabel="Back to My Applications"
      onBack={() => navigate('/student/applications')}
    >
      <div className="space-y-5">
        {/* Horizontal Application Header Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-primary">
                <Award size={26} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {application.scholarshipTitle}
                  </h1>
                  <StatusBadge label={badge.label} tone={badge.tone} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {application.providerName} · {application.referenceCode}
                </p>
              </div>
            </div>

            {isUnderReviewStatus(application.status) && (
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setIsCancelConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-60 lg:self-auto"
              >
                <XCircle size={15} />
                Cancel Application
              </button>
            )}
          </div>
        </section>

        {/* Tabs & Details Below */}
        <DetailTabs tabs={tabs} />
      </div>

      <ConfirmModal
        open={isCancelConfirmOpen}
        title="Cancel Application"
        message={`Are you sure you want to cancel your application for "${application.scholarshipTitle}"?`}
        confirmLabel="Cancel Application"
        variant="danger"
        isConfirming={isCancelling}
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => setIsCancelConfirmOpen(false)}
      />

      <FeedbackModal
        open={feedback.open}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
      />
    </DetailPageLayout>
  );
};

export default StudentApplicationDetailsPage;
