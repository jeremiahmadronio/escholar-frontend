import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  LoaderCircle,
  MessageSquare,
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
  providerApplicationApi,
  type ApplicationMessageItem,
  type ProviderApplicationDetail,
} from '../../config/api/scholarship.api';

const DEFAULT_NOTICE_TEMPLATE =
  'Congratulations on your scholarship approval! Please submit your active contact number and email in the Contact Information tab so our coordinator can reach you directly regarding grant claiming.';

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
    default:
      return { label: 'Under Review', tone: 'warning' };
  }
};

const isUnderReviewStatus = (status: string) => {
  const upper = status.toUpperCase();
  return upper !== 'APPROVED' && upper !== 'REJECTED' && upper !== 'CLOSED';
};

/** Provider detail view of a student application, TOR verification, contact info, and chat thread. */
const ProviderApplicantDetailsPage = () => {
  const navigate = useNavigate();
  const { applicationId } = useParams<{ applicationId: string }>();

  const parsedId = Number(applicationId);
  const isValidId = Number.isInteger(parsedId) && parsedId > 0;

  const [application, setApplication] =
    useState<ProviderApplicationDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [downloadingDocId, setDownloadingDocId] = useState<number | null>(null);

  const [reviewRemarks, setReviewRemarks] = useState('');
  const [decisionStatus, setDecisionStatus] = useState<
    'APPROVED' | 'REJECTED' | null
  >(null);
  const [isSubmittingDecision, setIsSubmittingDecision] = useState(false);

  const [noticeMessage, setNoticeMessage] = useState('');
  const [isSendingNotice, setIsSendingNotice] = useState(false);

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
      const res = await providerApplicationApi.getApplicationDetails(parsedId);
      if (res.data) {
        setApplication(res.data);
        setReviewRemarks(res.data.reviewRemarks ?? '');
        setNoticeMessage(res.data.providerNotice || DEFAULT_NOTICE_TEMPLATE);
        if (res.data.status.toUpperCase() === 'APPROVED') {
          setIsLoadingMessages(true);
          providerApplicationApi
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
          : 'Unable to load applicant details.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isValidId, parsedId]);

  useEffect(() => {
    void fetchDetails();
  }, [fetchDetails]);

  const handleOpenDocument = async (appId: number, documentId: number) => {
    setDownloadingDocId(documentId);
    try {
      const blob = await providerApplicationApi.getDocumentBlob(
        appId,
        documentId
      );
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Document Error',
        message:
          err instanceof Error ? err.message : 'Unable to open document.',
      });
    } finally {
      setDownloadingDocId(null);
    }
  };

  const handleConfirmDecision = async () => {
    if (!application || !decisionStatus) return;
    setIsSubmittingDecision(true);
    try {
      await providerApplicationApi.decideApplication(application.id, {
        status: decisionStatus,
        reviewRemarks: reviewRemarks.trim() || undefined,
      });
      const verb = decisionStatus === 'APPROVED' ? 'approved' : 'rejected';
      setDecisionStatus(null);
      await fetchDetails();
      setFeedback({
        open: true,
        variant: 'success',
        title:
          decisionStatus === 'APPROVED'
            ? 'Applicant Approved'
            : 'Applicant Rejected',
        message: `${application.studentName}'s application has been ${verb}.`,
      });
    } catch (err) {
      setDecisionStatus(null);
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

  const handleSendNotice = async () => {
    if (!application || !noticeMessage.trim()) return;
    setIsSendingNotice(true);
    try {
      await providerApplicationApi.sendScholarNotice(
        application.id,
        noticeMessage.trim()
      );
      await fetchDetails();
      setFeedback({
        open: true,
        variant: 'success',
        title: 'Coordination Notice Sent',
        message: `Notice has been sent to ${application.studentName}.`,
      });
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Send Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to send coordination notice.',
      });
    } finally {
      setIsSendingNotice(false);
    }
  };

  const handleSendMessage = async () => {
    if (!application || !messageInput.trim()) return;
    setIsSendingMessage(true);
    try {
      const res = await providerApplicationApi.sendMessage(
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
        backLabel="Back to Applicant Pipeline"
        onBack={() => navigate('/provider/applicants')}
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
        backLabel="Back to Applicant Pipeline"
        onBack={() => navigate('/provider/applicants')}
      />
    );
  }

  if (errorMessage || !application) {
    return (
      <DetailPageLayout
        backLabel="Back to Applicant Pipeline"
        onBack={() => navigate('/provider/applicants')}
      >
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {errorMessage || 'Applicant details not found.'}
        </div>
      </DetailPageLayout>
    );
  }

  const badge = getStatusBadgeProps(application.status);
  const canReview = isUnderReviewStatus(application.status);
  const isApproved = application.status.toUpperCase() === 'APPROVED';

  const profileFields: DetailField[] = [
    { label: 'Applicant Name', value: application.studentName },
    { label: 'Account Email', value: application.studentEmail },
    { label: 'School / University', value: application.school || '—' },
    { label: 'Course', value: application.course || '—' },
    { label: 'Year Level', value: application.yearLevel || '—' },
    { label: 'Submitted On', value: formatDate(application.submittedAt) },
    { label: 'Reference Code', value: application.referenceCode },
    { label: 'Reviewed On', value: formatDate(application.reviewedAt) },
  ];

  const torFields: DetailField[] = [
    {
      label: 'Verification Priority',
      value:
        application.matchPriority === 'FULL_MATCH'
          ? 'Full Match'
          : 'Needs Review',
    },
    { label: 'Extracted Name (TOR)', value: application.extractedName || '—' },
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
    { label: 'TOR Year Level', value: application.extractedYearLevel || '—' },
    { label: 'TOR School', value: application.extractedSchool || '—' },
    { label: 'TOR Course', value: application.extractedCourse || '—' },
  ];

  const tabs: DetailTab[] = [
    {
      id: 'overview',
      label: 'Overview',
      content: (
        <div className="space-y-5">
          <DetailInfoCard
            title="Applicant Profile"
            fields={profileFields}
            columns={2}
          />

          <DetailInfoCard
            title="TOR & Academic Verification"
            fields={torFields}
            columns={2}
          >
            {application.gwaCheckNotes && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-800">
                {application.gwaCheckNotes}
              </div>
            )}
          </DetailInfoCard>

          <DetailInfoCard title="Review Decision & Remarks" fields={[]}>
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="provider-review-remarks"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Review Remarks (Optional)
                </label>
                <textarea
                  id="provider-review-remarks"
                  rows={3}
                  maxLength={1000}
                  disabled={!canReview}
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder={
                    canReview
                      ? 'Add notes or feedback for this applicant...'
                      : 'No review remarks recorded.'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-primary disabled:bg-slate-50"
                />
              </div>

              {canReview && (
                <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    disabled={isSubmittingDecision}
                    onClick={() => setDecisionStatus('REJECTED')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-60"
                  >
                    <XCircle size={15} />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingDecision}
                    onClick={() => setDecisionStatus('APPROVED')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
                  >
                    <CheckCircle2 size={15} />
                    Approve Applicant
                  </button>
                </div>
              )}
            </div>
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
                        void handleOpenDocument(application.id, doc.id)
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
    const contactFields: DetailField[] = [
      {
        label: 'Contact Number',
        value: application.scholarContactNumber || 'Not yet submitted',
      },
      {
        label: 'Contact Email',
        value: application.scholarContactSubmittedAt
          ? application.scholarContactChannel || application.studentEmail
          : 'Not yet submitted',
      },
      {
        label: 'Submitted On',
        value: application.scholarContactSubmittedAt
          ? formatDate(application.scholarContactSubmittedAt)
          : '—',
      },
    ];

    tabs.push({
      id: 'notice',
      label: 'Coordination Notice',
      content: (
        <DetailInfoCard title="Send Coordination Notice" fields={[]}>
          <div className="space-y-3">
            <textarea
              rows={4}
              maxLength={1500}
              value={noticeMessage}
              onChange={(e) => setNoticeMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-primary"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                {application.providerNoticeSentAt
                  ? `Last sent on ${formatDate(application.providerNoticeSentAt)}`
                  : 'Shown on the student’s Coordination Notice tab'}
              </span>
              <button
                type="button"
                disabled={isSendingNotice || !noticeMessage.trim()}
                onClick={() => void handleSendNotice()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
              >
                <Send size={13} />
                {isSendingNotice
                  ? 'Sending...'
                  : application.providerNotice
                    ? 'Update Notice'
                    : 'Send Notice'}
              </button>
            </div>
          </div>
        </DetailInfoCard>
      ),
    });

    tabs.push({
      id: 'contact',
      label: 'Contact Information',
      content: (
        <DetailInfoCard
          title="Scholar Contact Information"
          fields={contactFields}
          columns={2}
        >
          {application.scholarContactNotes && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Availability / Notes
              </p>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {application.scholarContactNotes}
              </p>
            </div>
          )}
        </DetailInfoCard>
      ),
    });

    tabs.push({
      id: 'messages',
      label: 'Messages',
      content: (
        <DetailInfoCard
          title={`Conversation with ${application.studentName}`}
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
                  No messages yet. Start a conversation with{' '}
                  {application.studentName}.
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderRole === 'PROVIDER';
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
                placeholder="Write a message to the scholar..."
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
      backLabel="Back to Applicant Pipeline"
      onBack={() => navigate('/provider/applicants')}
    >
      <div className="space-y-5">
        {/* Horizontal Applicant Header Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-primary">
                <GraduationCap size={26} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {application.studentName}
                  </h1>
                  <StatusBadge label={badge.label} tone={badge.tone} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {application.scholarshipTitle} · {application.referenceCode}
                </p>
              </div>
            </div>

            {canReview && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSubmittingDecision}
                  onClick={() => setDecisionStatus('REJECTED')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-60"
                >
                  <XCircle size={15} />
                  Reject
                </button>
                <button
                  type="button"
                  disabled={isSubmittingDecision}
                  onClick={() => setDecisionStatus('APPROVED')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  <CheckCircle2 size={15} />
                  Approve
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Tabs & Details Below */}
        <DetailTabs tabs={tabs} />
      </div>

      <ConfirmModal
        open={Boolean(decisionStatus)}
        title={
          decisionStatus === 'APPROVED'
            ? 'Approve Applicant'
            : 'Reject Applicant'
        }
        message={
          decisionStatus === 'APPROVED'
            ? `Approve ${application.studentName} for "${application.scholarshipTitle}"?`
            : `Reject ${application.studentName}'s application for "${application.scholarshipTitle}"?`
        }
        confirmLabel={decisionStatus === 'APPROVED' ? 'Approve' : 'Reject'}
        variant={decisionStatus === 'REJECTED' ? 'danger' : 'primary'}
        isConfirming={isSubmittingDecision}
        onClose={() => setDecisionStatus(null)}
        onConfirm={() => void handleConfirmDecision()}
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

export default ProviderApplicantDetailsPage;
