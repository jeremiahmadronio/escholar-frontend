import { useEffect, useMemo, useRef, useState } from 'react';
import { fileTypeFromBlob } from 'file-type';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LoaderCircle,
  Upload,
  X,
} from 'lucide-react';
import {
  studentScholarshipApi,
  type StudentProfileSummary,
  type StudentScholarshipDetail,
  type StudentScholarshipSummary,
  type TorVerificationResponse,
} from '../../config/api/scholarship.api';

interface ApplyScholarshipModalProps {
  scholarship: StudentScholarshipSummary | null;
  primaryTag: string;
  onClose: () => void;
  onSubmitted: (scholarshipId: number) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ACCEPTED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

const countWords = (text: string): number => {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/** Application modal guiding students through TOR verification, document uploads, and essay responses. */
const ApplyScholarshipModal = ({
  scholarship,
  primaryTag,
  onClose,
  onSubmitted,
}: ApplyScholarshipModalProps) => {
  const [detail, setDetail] = useState<StudentScholarshipDetail | null>(null);
  const [profile, setProfile] = useState<StudentProfileSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [filesByRequirementId, setFilesByRequirementId] = useState<
    Record<number, File>
  >({});
  const [torFile, setTorFile] = useState<File | null>(null);
  const [torVerification, setTorVerification] =
    useState<TorVerificationResponse | null>(null);
  const [isVerifyingTor, setIsVerifyingTor] = useState(false);
  const [essaysByPromptId, setEssaysByPromptId] = useState<
    Record<number, string>
  >({});

  const fileInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const torInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!scholarship) {
      setDetail(null);
      setProfile(null);
      setFilesByRequirementId({});
      setTorFile(null);
      setTorVerification(null);
      setIsVerifyingTor(false);
      setEssaysByPromptId({});
      setErrorMessage('');
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setErrorMessage('');
    setFilesByRequirementId({});
    setTorFile(null);
    setTorVerification(null);
    setIsVerifyingTor(false);
    setEssaysByPromptId({});

    Promise.all([
      studentScholarshipApi.getScholarshipDetails(scholarship.id),
      studentScholarshipApi.getMyProfileSummary(),
    ])
      .then(([detailRes, profileRes]) => {
        if (cancelled) return;
        if (detailRes.data) setDetail(detailRes.data);
        if (profileRes.data) setProfile(profileRes.data);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to load application requirements.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scholarship]);

  const missingRequirementsCount = useMemo(() => {
    if (!detail) return 0;
    return detail.requirements.filter((req) => !filesByRequirementId[req.id])
      .length;
  }, [detail, filesByRequirementId]);

  const hasInvalidEssays = useMemo(() => {
    if (!detail) return false;
    return detail.essayPrompts.some((prompt) => {
      const answer = essaysByPromptId[prompt.id] ?? '';
      const words = countWords(answer);
      return words > prompt.maxWords;
    });
  }, [detail, essaysByPromptId]);

  if (!scholarship) return null;

  const validateFile = async (file: File): Promise<boolean> => {
    setErrorMessage('');
    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage(
        `"${file.name}" exceeds the 5 MB maximum file size limit.`
      );
      return false;
    }

    const detected = await fileTypeFromBlob(file);
    const detectedMime = detected?.mime ?? '';
    if (!ACCEPTED_TYPES.includes(detectedMime)) {
      setErrorMessage(
        `"${file.name}" is not a valid PDF or photo (JPG, PNG, WEBP).`
      );
      return false;
    }
    return true;
  };

  const handleFileChange = async (
    requirementId: number,
    file: File | undefined
  ) => {
    if (!file) return;
    const valid = await validateFile(file);
    if (!valid) {
      const inputEl = fileInputRefs.current[requirementId];
      if (inputEl) inputEl.value = '';
      return;
    }
    setFilesByRequirementId((prev) => ({
      ...prev,
      [requirementId]: file,
    }));
  };

  const handleTorFileChange = async (file: File | undefined) => {
    if (!file || !detail) return;
    const valid = await validateFile(file);
    if (!valid) {
      if (torInputRef.current) torInputRef.current.value = '';
      return;
    }

    setTorFile(file);
    setTorVerification(null);
    setIsVerifyingTor(true);
    setErrorMessage('');
    try {
      const res = await studentScholarshipApi.verifyTor(detail.id, file);
      if (res.data) {
        setTorVerification(res.data);
        if (!res.data.eligibleToSubmit) {
          setErrorMessage(res.data.statusMessage);
        }
      }
    } catch (err) {
      setTorVerification(null);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to verify TOR / Grade Slip.'
      );
    } finally {
      setIsVerifyingTor(false);
    }
  };

  const handleRemoveTorFile = () => {
    setTorFile(null);
    setTorVerification(null);
    setIsVerifyingTor(false);
    if (torInputRef.current) {
      torInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (requirementId: number) => {
    setFilesByRequirementId((prev) => {
      const next = { ...prev };
      delete next[requirementId];
      return next;
    });
    const inputEl = fileInputRefs.current[requirementId];
    if (inputEl) {
      inputEl.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || isSubmitting) return;

    if (!torFile || !torVerification?.eligibleToSubmit) {
      setErrorMessage(
        torVerification?.statusMessage ||
          'Please upload a valid, verified TOR / Grade Document before submitting.'
      );
      return;
    }
    if (missingRequirementsCount > 0) {
      setErrorMessage(
        'Please upload all required documents before submitting your application.'
      );
      return;
    }
    if (hasInvalidEssays) {
      setErrorMessage(
        'One or more essay responses exceed the maximum word limit.'
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const essays = detail.essayPrompts
        .map((p) => ({
          promptId: p.id,
          answerText: (essaysByPromptId[p.id] ?? '').trim(),
        }))
        .filter((item) => item.answerText.length > 0);
      await studentScholarshipApi.submitApplication(
        detail.id,
        torFile,
        filesByRequirementId,
        essays
      );
      onSubmitted(detail.id);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to submit application. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit =
    !isLoading &&
    !isSubmitting &&
    !isVerifyingTor &&
    Boolean(detail) &&
    Boolean(torFile) &&
    Boolean(torVerification?.eligibleToSubmit) &&
    missingRequirementsCount === 0 &&
    !hasInvalidEssays;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close application modal"
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
      />
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                {primaryTag}
              </span>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-primary">
                {scholarship.matchScore}% Match
              </span>
            </div>
            <h2 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900">
              {scholarship.title}
            </h2>
            <p className="mt-0.5 text-sm font-medium text-slate-500">
              {scholarship.providerName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {isLoading ? (
            <div className="flex h-52 items-center justify-center text-sm text-slate-500">
              <span className="inline-flex items-center gap-2">
                <LoaderCircle size={16} className="animate-spin text-primary" />
                Loading application requirements...
              </span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                {/* Left Column: Verified Student Profile */}
                <div className="space-y-4 md:col-span-5">
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                    <p className="text-sm font-bold text-primary">
                      Student Profile Summary
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-blue-900/80">
                      Your verified student details will be attached to this
                      application.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Student Applicant Name (From Uploaded TOR)
                      </p>
                      <div className="mt-1.5 flex h-10 w-full select-none items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700">
                        {isVerifyingTor ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-500">
                            <LoaderCircle size={13} className="animate-spin" />
                            Extracting from TOR...
                          </span>
                        ) : torVerification?.extractedName ? (
                          <span className="truncate font-semibold text-slate-900">
                            {torVerification.extractedName}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Upload TOR / Grade Slip to verify
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Academic GWA (From Uploaded TOR)
                      </p>
                      <div className="mt-1.5 flex h-10 w-full select-none items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700">
                        {isVerifyingTor ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-500">
                            <LoaderCircle size={13} className="animate-spin" />
                            Extracting GWA...
                          </span>
                        ) : torVerification?.extractedGwa !== null &&
                          torVerification?.extractedGwa !== undefined ? (
                          <span className="font-semibold text-slate-900">
                            {torVerification.extractedGwa.toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Upload TOR / Grade Slip to verify
                          </span>
                        )}
                      </div>
                    </div>

                    {torVerification && (
                      <div
                        className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                          torVerification.matchPriority === 'FULL_MATCH'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : torVerification.matchPriority === 'NEEDS_REVIEW'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        <p className="font-semibold">
                          {torVerification.matchPriority === 'FULL_MATCH'
                            ? 'TOR Verified — Full Match'
                            : torVerification.matchPriority === 'NEEDS_REVIEW'
                              ? 'Verified — Flagged for Provider Review'
                              : 'TOR Verification Failed'}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-90">
                          {torVerification.statusMessage}
                        </p>
                        {torVerification.mismatchNotes.length > 0 &&
                          (torVerification.eligibleToSubmit ||
                            torVerification.mismatchNotes.length > 1) && (
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px]">
                              {torVerification.mismatchNotes.map((note) => (
                                <li key={note}>{note}</li>
                              ))}
                            </ul>
                          )}
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Enrolled School / University
                      </p>
                      <div className="mt-1.5 flex h-10 w-full select-none items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800">
                        <span className="truncate">
                          {profile?.school ?? 'Not set'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          Course
                        </p>
                        <div className="mt-1.5 flex h-10 w-full select-none items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800">
                          <span className="truncate">
                            {profile?.course ?? 'Not set'}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          Year Level
                        </p>
                        <div className="mt-1.5 flex h-10 w-full select-none items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800">
                          <span className="truncate">
                            {profile?.yearLevel ?? 'Not set'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: TOR + Attach Required Documents */}
                <div className="space-y-4 md:col-span-7">
                  {/* Dedicated TOR / Grade Document Upload */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        Academic Record (TOR / Grade Slip){' '}
                        <span className="text-rose-500">*</span>
                      </p>
                      <span className="text-[11px] font-medium text-slate-400">
                        Photo &amp; PDF only · Max 5 MB
                      </span>
                    </div>

                    <div
                      className={`mt-3 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                        torFile
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {torFile ? (
                          <CheckCircle2
                            size={16}
                            className="shrink-0 text-emerald-600"
                          />
                        ) : (
                          <FileText
                            size={16}
                            className="shrink-0 text-slate-400"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800">
                            Transcript of Records (TOR) / Grade Slip{' '}
                            <span className="text-rose-500">*</span>
                          </p>
                          {torFile ? (
                            <p className="truncate text-[11px] font-medium text-emerald-700">
                              {torFile.name} ({formatFileSize(torFile.size)})
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-400">
                              Required for Name &amp; GWA verification
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <input
                          ref={torInputRef}
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          onChange={(e) =>
                            void handleTorFileChange(e.target.files?.[0])
                          }
                        />
                        <button
                          type="button"
                          onClick={() => torInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Upload size={13} />
                          {torFile ? 'Replace' : 'Upload'}
                        </button>
                        {torFile && (
                          <button
                            type="button"
                            onClick={handleRemoveTorFile}
                            aria-label="Remove TOR file"
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Required Scholarship Documents */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        Attach Required Documents (
                        {detail?.requirements.length ?? 0}){' '}
                        {(detail?.requirements.length ?? 0) > 0 && (
                          <span className="text-rose-500">*</span>
                        )}
                      </p>
                      <span className="text-[11px] font-medium text-slate-400">
                        Photo &amp; PDF only · Max 5 MB
                      </span>
                    </div>

                    {detail && detail.requirements.length > 0 ? (
                      <div className="mt-3.5 space-y-2.5">
                        {detail.requirements.map((req) => {
                          const attached = filesByRequirementId[req.id];
                          return (
                            <div
                              key={req.id}
                              className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                                attached
                                  ? 'border-emerald-200 bg-emerald-50/40'
                                  : 'border-slate-200 bg-slate-50/50'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                {attached ? (
                                  <CheckCircle2
                                    size={16}
                                    className="shrink-0 text-emerald-600"
                                  />
                                ) : (
                                  <FileText
                                    size={16}
                                    className="shrink-0 text-slate-400"
                                  />
                                )}
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-slate-800">
                                    {req.label}{' '}
                                    <span className="text-rose-500">*</span>
                                  </p>
                                  {attached ? (
                                    <p className="truncate text-[11px] font-medium text-emerald-700">
                                      {attached.name} (
                                      {formatFileSize(attached.size)})
                                    </p>
                                  ) : (
                                    <p className="text-[11px] text-slate-400">
                                      Required file
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <input
                                  ref={(el) => {
                                    fileInputRefs.current[req.id] = el;
                                  }}
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                                  className="hidden"
                                  onChange={(e) =>
                                    void handleFileChange(
                                      req.id,
                                      e.target.files?.[0]
                                    )
                                  }
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    fileInputRefs.current[req.id]?.click()
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                                >
                                  <Upload size={13} />
                                  {attached ? 'Replace' : 'Upload'}
                                </button>
                                {attached && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveFile(req.id)}
                                    aria-label={`Remove ${req.label}`}
                                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-slate-500">
                        No document uploads required for this scholarship
                        program.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Essay Questions */}
              {detail && detail.essayPrompts.length > 0 && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">
                      Essay Questions ({detail.essayPrompts.length})
                    </p>
                    <span className="text-[11px] font-medium text-slate-400">
                      Optional
                    </span>
                  </div>
                  <div className="space-y-4">
                    {detail.essayPrompts.map((prompt, idx) => {
                      const answer = essaysByPromptId[prompt.id] ?? '';
                      const words = countWords(answer);
                      const overLimit = words > prompt.maxWords;
                      return (
                        <div key={prompt.id} className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <label className="text-xs font-semibold text-slate-800">
                              {idx + 1}. {prompt.prompt}
                            </label>
                            <span
                              className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                                overLimit ? 'text-rose-600' : 'text-slate-400'
                              }`}
                            >
                              {words}/{prompt.maxWords} words
                            </span>
                          </div>
                          <textarea
                            rows={3}
                            value={answer}
                            onChange={(e) =>
                              setEssaysByPromptId((prev) => ({
                                ...prev,
                                [prompt.id]: e.target.value,
                              }))
                            }
                            placeholder="Write your response here (optional)..."
                            className={`w-full rounded-lg border bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 ${
                              overLimit
                                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
                                : 'border-slate-300 focus:border-primary focus:ring-primary/15'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4">
          <p className="text-xs text-slate-500">
            {!torFile
              ? 'Upload TOR / Grade Slip and required documents to submit'
              : detail && detail.requirements.length > 0
                ? missingRequirementsCount === 0
                  ? 'All required documents attached.'
                  : `${missingRequirementsCount} required document${missingRequirementsCount > 1 ? 's' : ''} remaining`
                : 'Ready to submit'}
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              {isSubmitting && (
                <LoaderCircle size={14} className="animate-spin" />
              )}
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ApplyScholarshipModal;
