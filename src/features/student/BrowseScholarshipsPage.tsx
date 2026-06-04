import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  LoaderCircle,
  Search,
  X,
} from 'lucide-react';
import {
  studentScholarshipApi,
  type StudentScholarshipDetail,
  type StudentScholarshipSummary,
} from '../../config/api/scholarship.api';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import ApplyScholarshipModal from './ApplyScholarshipModal';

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

const COURSE_FILTER_OPTIONS = [
  'All Programs',
  'STEM / Computer Science & IT',
  'Engineering & Tech',
  'Business & Accountancy',
  'Teacher Education',
  'Health Sciences / Nursing',
  'Arts & Humanities',
  'Social Sciences',
] as const;

const formatShortDate = (iso: string | null): string => {
  if (!iso) return 'Open';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatCurrency = (val: number | null): string | null => {
  if (val === null || val === undefined) return null;
  return `₱${val.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
};

const getPrimaryTag = (item: StudentScholarshipSummary): string => {
  if (item.targetCourses.length === 0) return 'All Courses';
  if (item.targetCourses.length === 1) {
    return SHORT_COURSE_LABELS[item.targetCourses[0]] ?? item.targetCourses[0];
  }
  return `${item.targetCourses.length} Courses`;
};

interface BrowseScholarshipsPageProps {
  mode?: 'browse' | 'saved';
}

/** Student page for browsing or viewing saved scholarships ranked by eligibility and match score. */
const BrowseScholarshipsPage = ({
  mode = 'browse',
}: BrowseScholarshipsPageProps) => {
  const isSavedMode = mode === 'saved';
  const [scholarships, setScholarships] = useState<StudentScholarshipSummary[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('All Programs');
  const [eligibilityFilter, setEligibilityFilter] = useState<
    'ALL' | 'ELIGIBLE'
  >('ALL');
  const [savingIds, setSavingIds] = useState<number[]>([]);

  const [detailTarget, setDetailTarget] =
    useState<StudentScholarshipSummary | null>(null);
  const [applyTarget, setApplyTarget] =
    useState<StudentScholarshipSummary | null>(null);
  const [fullDetails, setFullDetails] =
    useState<StudentScholarshipDetail | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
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

  const loadScholarships = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = isSavedMode
        ? await studentScholarshipApi.listSavedScholarships()
        : await studentScholarshipApi.browseScholarships();
      if (res.data) {
        setScholarships(res.data);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load scholarships.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [isSavedMode]);

  useEffect(() => {
    void loadScholarships();
  }, [loadScholarships]);

  const toggleSave = async (item: StudentScholarshipSummary) => {
    if (savingIds.includes(item.id)) return;
    const nextSaved = !item.saved;

    setSavingIds((prev) => [...prev, item.id]);
    setScholarships((prev) => {
      if (isSavedMode && !nextSaved) {
        return prev.filter((s) => s.id !== item.id);
      }
      return prev.map((s) =>
        s.id === item.id ? { ...s, saved: nextSaved } : s
      );
    });
    if (detailTarget?.id === item.id) {
      setDetailTarget((prev) => (prev ? { ...prev, saved: nextSaved } : prev));
      if (isSavedMode && !nextSaved) {
        setDetailTarget(null);
      }
    }

    try {
      if (nextSaved) {
        await studentScholarshipApi.saveScholarship(item.id);
      } else {
        await studentScholarshipApi.unsaveScholarship(item.id);
      }
    } catch (err) {
      // Revert optimistic update
      setScholarships((prev) => {
        if (isSavedMode && !nextSaved) {
          return [item, ...prev];
        }
        return prev.map((s) =>
          s.id === item.id ? { ...s, saved: item.saved } : s
        );
      });
      setFeedback({
        open: true,
        variant: 'error',
        title: 'Bookmark Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to update saved scholarship.',
      });
    } finally {
      setSavingIds((prev) => prev.filter((id) => id !== item.id));
    }
  };

  const filteredScholarships = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scholarships.filter((item) => {
      if (eligibilityFilter === 'ELIGIBLE' && !item.eligible) {
        return false;
      }
      if (
        selectedCourse !== 'All Programs' &&
        !item.targetCourses.includes('All Accredited Programs') &&
        !item.targetCourses.includes(selectedCourse)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.providerName} ${item.description ?? ''} ${item.targetCourses.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [eligibilityFilter, scholarships, searchQuery, selectedCourse]);

  const handleApplyClick = (item: StudentScholarshipSummary) => {
    setDetailTarget(null);
    if (!item.eligible || item.applied) return;
    setApplyTarget(item);
  };

  const handleApplicationSubmitted = (scholarshipId: number) => {
    const targetTitle = applyTarget?.title ?? 'the scholarship';
    setApplyTarget(null);
    setScholarships((prev) =>
      prev.map((s) => (s.id === scholarshipId ? { ...s, applied: true } : s))
    );
    setFeedback({
      open: true,
      variant: 'success',
      title: 'Application Submitted',
      message: `Your application and required documents for "${targetTitle}" have been submitted.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isSavedMode ? 'Saved Scholarships' : 'Browse Scholarships'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isSavedMode
              ? 'Review bookmarked programs before applying.'
              : 'Explore active scholarship grants ranked by your profile match.'}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by scholarship title, provider, or keyword..."
              className="h-10 w-full rounded-lg border border-slate-300 bg-slate-50 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            >
              {COURSE_FILTER_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <select
              value={eligibilityFilter}
              onChange={(e) =>
                setEligibilityFilter(e.target.value as 'ALL' | 'ELIGIBLE')
              }
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            >
              <option value="ALL">All Scholarships</option>
              <option value="ELIGIBLE">Eligible Matches Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          <span className="inline-flex items-center gap-2">
            <LoaderCircle size={16} className="animate-spin text-primary" />
            Matching scholarships to your profile...
          </span>
        </div>
      ) : errorMessage ? (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      ) : filteredScholarships.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-800">
            {isSavedMode && scholarships.length === 0
              ? 'No saved scholarships yet'
              : 'No matching scholarships found'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {isSavedMode && scholarships.length === 0
              ? 'Bookmark scholarship programs from Browse Scholarships to review them here.'
              : 'Try adjusting your search or filter options.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredScholarships.map((item) => {
            const isSaved = item.saved;
            const monthly = formatCurrency(item.monthlyAllowance);
            const tuition = formatCurrency(item.tuitionSubsidy);
            const benefitLabel = monthly
              ? 'Monthly Stipend'
              : tuition
                ? 'Tuition Subsidy'
                : 'Grant Benefits';
            const benefitValue = monthly
              ? `${monthly} / mo`
              : tuition
                ? `${tuition} / sem`
                : 'See details';

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        {getPrimaryTag(item)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          item.eligible
                            ? 'border border-blue-200 bg-blue-50 text-primary'
                            : 'border border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.matchScore}% Match
                      </span>
                      {!item.eligible && (
                        <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600">
                          Not Eligible
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={savingIds.includes(item.id)}
                      onClick={() => void toggleSave(item)}
                      aria-label={
                        isSaved ? 'Remove bookmark' : 'Save scholarship'
                      }
                      className={`rounded-lg p-1.5 transition-colors ${
                        isSaved
                          ? 'text-primary hover:bg-blue-50'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                      }`}
                    >
                      <Bookmark
                        size={18}
                        fill={isSaved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Title & Provider */}
                  <h2 className="mt-3.5 line-clamp-2 text-lg font-bold leading-snug text-slate-900">
                    {item.title}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">
                    {item.providerName}
                  </p>

                  {/* Description */}
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-500">
                    {item.description || 'No description provided.'}
                  </p>
                </div>

                {/* Metadata & Actions */}
                <div className="mt-5 space-y-4">
                  <dl className="space-y-2 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">{benefitLabel}</dt>
                      <dd className="font-bold text-primary">{benefitValue}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">GWA Cutoff</dt>
                      <dd className="font-semibold text-slate-800">
                        {item.enforceMinGwa && item.minGwa !== null
                          ? `GWA ${item.minGwa.toFixed(2)}`
                          : 'No GWA cutoff'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Slots Left</dt>
                      <dd className="font-semibold text-emerald-700">
                        {item.slotsAvailable
                          ? `${item.slotsLeft} of ${item.slotsAvailable}`
                          : 'Open'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Deadline</dt>
                      <dd className="font-semibold text-rose-600">
                        {formatShortDate(item.applicationEnd)}
                      </dd>
                    </div>
                  </dl>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDetailTarget(item);
                        setFullDetails(null);
                        setIsLoadingDetails(true);
                        void studentScholarshipApi
                          .getScholarshipDetails(item.id)
                          .then((res) => {
                            if (res.data) setFullDetails(res.data);
                          })
                          .catch(() => {
                            // Keep summary fallback if detail fetch fails
                          })
                          .finally(() => setIsLoadingDetails(false));
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      disabled={!item.eligible || item.applied}
                      onClick={() => handleApplyClick(item)}
                      className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                    >
                      {item.applied
                        ? 'Applied'
                        : item.eligible
                          ? 'Apply Now'
                          : 'Not Eligible'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Details Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close details"
            onClick={() => setDetailTarget(null)}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs"
          />
          <div className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            {/* Sticky Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {getPrimaryTag(detailTarget)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      detailTarget.eligible
                        ? 'border border-blue-200 bg-blue-50 text-primary'
                        : 'border border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {detailTarget.matchScore}% Match
                  </span>
                </div>
                <h2 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900">
                  {detailTarget.title}
                </h2>
                <p className="mt-0.5 text-sm font-medium text-slate-500">
                  {detailTarget.providerName}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={savingIds.includes(detailTarget.id)}
                  onClick={() => void toggleSave(detailTarget)}
                  aria-label="Bookmark scholarship"
                  className={`rounded-lg p-2 transition-colors ${
                    detailTarget.saved
                      ? 'bg-blue-50 text-primary'
                      : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <Bookmark
                    size={18}
                    fill={detailTarget.saved ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  aria-label="Close modal"
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
              <p className="whitespace-pre-line leading-relaxed text-slate-600">
                {(fullDetails?.description ?? detailTarget.description) ||
                  'No description provided.'}
              </p>

              {/* Key Info & Benefits */}
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    Tuition Subsidy
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {formatCurrency(
                      fullDetails?.tuitionSubsidy ?? detailTarget.tuitionSubsidy
                    ) ?? 'Not specified'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    Monthly Stipend
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {formatCurrency(
                      fullDetails?.monthlyAllowance ??
                        detailTarget.monthlyAllowance
                    ) ?? 'Not specified'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    Book Allowance
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {formatCurrency(
                      fullDetails?.bookAllowance ?? detailTarget.bookAllowance
                    ) ?? 'Not specified'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    Application Window
                  </p>
                  <p className="mt-1 whitespace-nowrap text-xs font-semibold text-slate-800 sm:text-sm">
                    {formatShortDate(detailTarget.applicationStart)} –{' '}
                    {formatShortDate(detailTarget.applicationEnd)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    Slots Left
                  </p>
                  <p className="mt-1 text-sm font-semibold text-emerald-700">
                    {detailTarget.slotsAvailable
                      ? `${detailTarget.slotsLeft} of ${detailTarget.slotsAvailable}`
                      : 'Open'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400">
                    Year Level
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {detailTarget.yearLevel === 'ANY'
                      ? 'All Year Levels'
                      : detailTarget.yearLevel}
                  </p>
                </div>
              </div>

              {/* Eligibility Match Breakdown */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Your Eligibility
                </p>
                <div className="space-y-2">
                  {detailTarget.matchReasons.map((r) => (
                    <p
                      key={r}
                      className="flex items-center gap-2 text-xs font-medium text-emerald-700"
                    >
                      <CheckCircle2 size={15} className="shrink-0" />
                      <span>{r}</span>
                    </p>
                  ))}
                  {detailTarget.ineligibleReasons.map((r) => (
                    <p
                      key={r}
                      className="flex items-center gap-2 text-xs font-medium text-rose-600"
                    >
                      <AlertCircle size={15} className="shrink-0" />
                      <span>{r}</span>
                    </p>
                  ))}
                </div>
              </div>

              {isLoadingDetails ? (
                <div className="flex items-center justify-center py-6 text-xs text-slate-500">
                  <LoaderCircle
                    size={16}
                    className="mr-2 animate-spin text-primary"
                  />
                  Loading full requirements &amp; prompts...
                </div>
              ) : (
                fullDetails && (
                  <>
                    {/* Target Courses & Priority Sectors */}
                    {(fullDetails.targetCourses.length > 0 ||
                      fullDetails.prioritySectors.length > 0) && (
                      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Target Courses
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {fullDetails.targetCourses.length > 0 ? (
                              fullDetails.targetCourses.map((course) => (
                                <span
                                  key={course}
                                  className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-primary"
                                >
                                  {course}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">
                                All Accredited Programs
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Priority Sectors
                          </p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {fullDetails.prioritySectors.length > 0 ? (
                              fullDetails.prioritySectors.map((sector) => (
                                <span
                                  key={sector}
                                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                                >
                                  {sector}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">
                                None specified
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Required Documents */}
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Documents to Prepare ({fullDetails.requirements.length})
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Prepare clear PDF or image copies of these documents before applying.
                        </p>
                      </div>
                      {fullDetails.requirements.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {fullDetails.requirements.map((req) => (
                            <div
                              key={req.id}
                              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                            >
                              <CheckCircle2
                                size={15}
                                className="shrink-0 text-primary"
                              />
                              <span className="text-xs font-semibold text-slate-800">
                                {req.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          No documents specified.
                        </p>
                      )}
                    </div>

                    {/* Essay Questions */}
                    {fullDetails.essayPrompts.length > 0 && (
                      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Essay Questions ({fullDetails.essayPrompts.length})
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            You will be asked to answer {fullDetails.essayPrompts.length === 1 ? 'this question' : 'these questions'} when you apply.
                          </p>
                        </div>
                        <div className="space-y-2.5">
                          {fullDetails.essayPrompts.map((p, idx) => (
                            <div
                              key={p.id}
                              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                            >
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-800">
                                  {p.prompt}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-400">
                                  Max {p.maxWords} words
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )
              )}
            </div>

            {/* Sticky Footer CTA */}
            <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                {detailTarget.eligible ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={14} />
                    Eligible to Apply
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
                    <AlertCircle size={14} />
                    Does not meet all criteria
                  </span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={!detailTarget.eligible || detailTarget.applied}
                  onClick={() => handleApplyClick(detailTarget)}
                  className="rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
                >
                  {detailTarget.applied
                    ? 'Applied'
                    : detailTarget.eligible
                      ? 'Apply Now'
                      : 'Not Eligible'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ApplyScholarshipModal
        scholarship={applyTarget}
        primaryTag={applyTarget ? getPrimaryTag(applyTarget) : ''}
        onClose={() => setApplyTarget(null)}
        onSubmitted={handleApplicationSubmitted}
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

export default BrowseScholarshipsPage;
