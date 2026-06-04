import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Compass,
  FileText,
  GraduationCap,
  Settings,
} from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import bannerSvg from '../../assets/escholar-banner-.svg';
import {
  studentSettingsApi,
  type StudentSettingsProfileData,
} from '../../config/api/studentSettings.api';
import {
  studentScholarshipApi,
  type StudentApplicationStats,
  type StudentApplicationSummary,
  type StudentScholarshipSummary,
} from '../../config/api/scholarship.api';
import { STUDENT_PROFILE_UPDATED_EVENT } from '../../layouts/Sidebar';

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

const formatAllowance = (item: StudentScholarshipSummary): string => {
  if (item.monthlyAllowance !== null && item.monthlyAllowance !== undefined) {
    return `₱${item.monthlyAllowance.toLocaleString('en-US', {
      maximumFractionDigits: 0,
    })} / mo`;
  }
  if (item.tuitionSubsidy !== null && item.tuitionSubsidy !== undefined) {
    return `₱${item.tuitionSubsidy.toLocaleString('en-US', {
      maximumFractionDigits: 0,
    })} / sem`;
  }
  return 'See details';
};

const getStatusBadgeProps = (
  status: string
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } => {
  switch (status.toUpperCase()) {
    case 'APPROVED':
      return { label: 'Approved', tone: 'success' };
    case 'REJECTED':
    case 'CLOSED':
    case 'CANCELLED':
      return {
        label: status.toUpperCase() === 'CANCELLED' ? 'Cancelled' : 'Rejected',
        tone: 'danger',
      };
    default:
      return { label: 'Under Review', tone: 'warning' };
  }
};

/** Student dashboard showing application KPIs, top matched scholarships, and recent submissions. */
const StudentDashboardPage = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<StudentSettingsProfileData | null>(
    null
  );
  const [scholarships, setScholarships] = useState<StudentScholarshipSummary[]>(
    []
  );
  const [savedCount, setSavedCount] = useState<number>(0);
  const [appStats, setAppStats] = useState<StudentApplicationStats | null>(
    null
  );
  const [recentApps, setRecentApps] = useState<StudentApplicationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const [profileRes, scholarshipsRes, savedRes, statsRes, appsRes] =
        await Promise.all([
          studentSettingsApi.getProfile().catch(() => null),
          studentScholarshipApi.browseScholarships().catch(() => null),
          studentScholarshipApi.listSavedScholarships().catch(() => null),
          studentScholarshipApi.getMyApplicationStats().catch(() => null),
          studentScholarshipApi.listMyApplications().catch(() => null),
        ]);
      if (profileRes?.data) setProfile(profileRes.data);
      if (scholarshipsRes?.data) setScholarships(scholarshipsRes.data);
      if (savedRes?.data) setSavedCount(savedRes.data.length);
      if (statsRes?.data) setAppStats(statsRes.data);
      if (appsRes?.data) setRecentApps(appsRes.data.slice(0, 4));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();

    const handleProfileUpdated = (event: Event) => {
      const custom = event as CustomEvent<
        StudentSettingsProfileData | undefined
      >;
      if (custom.detail) {
        setProfile(custom.detail);
      } else {
        void loadDashboard();
      }
    };
    window.addEventListener(
      STUDENT_PROFILE_UPDATED_EVENT,
      handleProfileUpdated
    );
    return () => {
      window.removeEventListener(
        STUDENT_PROFILE_UPDATED_EVENT,
        handleProfileUpdated
      );
    };
  }, [loadDashboard]);

  const studentFullName = profile
    ? [profile.firstName, profile.lastName]
        .filter((s) => Boolean(s && s.trim()))
        .join(' ')
        .trim()
    : '';

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  const eligibleMatches = useMemo(
    () => scholarships.filter((s) => s.eligible),
    [scholarships]
  );

  const topMatchedPrograms = useMemo(
    () => eligibleMatches.slice(0, 4),
    [eligibleMatches]
  );

  const kpiCards = useMemo(
    () => [
      {
        label: 'Eligible Matches',
        value: isLoading ? '—' : eligibleMatches.length,
        sublabel: `of ${scholarships.length} open programs`,
        icon: BookOpen,
        highlight: true,
      },
      {
        label: 'Under Review',
        value: isLoading ? '—' : (appStats?.underReview ?? 0),
        sublabel: `${appStats?.totalSubmitted ?? 0} total submitted`,
        icon: Clock,
        highlight: false,
      },
      {
        label: 'Awarded Grants',
        value: isLoading ? '—' : (appStats?.approved ?? 0),
        sublabel: 'Active scholar beneficiary',
        icon: Award,
        highlight: false,
      },
      {
        label: 'Profile GWA',
        value:
          profile?.gpa !== null && profile?.gpa !== undefined
            ? profile.gpa.toFixed(2)
            : '—',
        sublabel: profile?.yearLevel || 'Set in Account Settings',
        icon: GraduationCap,
        highlight: false,
      },
    ],
    [appStats, eligibleMatches.length, isLoading, profile, scholarships.length]
  );

  const quickAccessCards = useMemo(
    () => [
      {
        label: 'Browse',
        sublabel: `${scholarships.length} open programs`,
        path: '/student/scholarships',
        icon: Compass,
        bg: 'bg-primary text-white',
        iconBg: 'bg-white/15 text-white',
        subText: 'text-blue-100',
      },
      {
        label: 'Saved',
        sublabel: `${savedCount} bookmarked`,
        path: '/student/saved',
        icon: Bookmark,
        bg: 'bg-amber-500 text-white',
        iconBg: 'bg-white/20 text-white',
        subText: 'text-amber-50',
      },
      {
        label: 'Applications',
        sublabel: 'Track submissions',
        path: '/student/applications',
        icon: FileText,
        bg: 'bg-slate-800 text-white',
        iconBg: 'bg-white/15 text-white',
        subText: 'text-slate-300',
      },
      {
        label: 'Settings',
        sublabel: 'Profile & GWA',
        path: '/student/settings',
        icon: Settings,
        bg: 'bg-sky-600 text-white',
        iconBg: 'bg-white/15 text-white',
        subText: 'text-sky-100',
      },
    ],
    [savedCount, scholarships.length]
  );

  const readinessChecklist = useMemo(
    () => [
      {
        label: 'Full Name',
        done: Boolean(profile?.firstName?.trim() && profile?.lastName?.trim()),
      },
      {
        label: 'School / University',
        done: Boolean(profile?.school?.trim()),
      },
      {
        label: 'Degree / Course',
        done: Boolean(profile?.course?.trim()),
      },
      {
        label: 'Year Level',
        done: Boolean(profile?.yearLevel?.trim()),
      },
      {
        label: 'Current GWA',
        done: profile?.gpa !== null && profile?.gpa !== undefined,
      },
    ],
    [profile]
  );

  const completedChecklistCount = readinessChecklist.filter(
    (item) => item.done
  ).length;
  const readinessPercent = Math.round(
    (completedChecklistCount / readinessChecklist.length) * 100
  );

  return (
    <div className="space-y-5">
      {/* Main 2-Column Dashboard Grid (matching Admin Dashboard) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Main Column */}
        <div className="space-y-6 xl:col-span-8">
          {/* Hero Welcome Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-blue-100/90 bg-[#EDF3FF] shadow-2xs">
            <img
              src={bannerSvg}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
            />
            <div className="relative z-10 max-w-md p-6 sm:p-7">
              <h1 className="text-2xl font-extrabold tracking-tight text-primary sm:text-[26px]">
                Hello, {studentFullName || 'Student'}!
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Welcome back! Here&apos;s your scholarship overview for today.
              </p>

              <div className="mt-4 flex flex-col gap-1.5 text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays size={15} className="shrink-0 text-primary" />
                  {todayFormatted}
                </span>
                <span className="inline-flex items-center gap-2">
                  <GraduationCap size={15} className="shrink-0 text-primary" />
                  {profile?.school || 'Student Portal'}
                  {profile?.course ? ` · ${profile.course}` : ''}
                </span>
              </div>
            </div>
          </section>

          {/* 4 KPI Cards */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Scholarship Overview
              </h2>
              <button
                type="button"
                onClick={() => navigate('/student/scholarships')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Browse all <ArrowRight size={13} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.label}
                    className={`flex flex-col justify-between rounded-2xl border p-4 shadow-2xs transition-all ${
                      card.highlight
                        ? 'border-primary bg-primary text-white'
                        : 'border-slate-200/90 bg-white text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          card.highlight ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {card.label}
                      </span>
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          card.highlight
                            ? 'bg-white/15 text-white'
                            : 'bg-blue-50 text-primary'
                        }`}
                      >
                        <Icon size={16} />
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="text-2xl font-extrabold leading-tight">
                        {card.value}
                      </p>
                      <p
                        className={`mt-1 truncate text-[11px] ${
                          card.highlight ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {card.sublabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Matched Scholarships */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Top Matched Scholarships
                </h2>
                <p className="text-xs text-slate-500">
                  Best-fit open programs ranked by your GWA and academic profile.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/student/scholarships')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                View all <ArrowRight size={13} />
              </button>
            </div>

            {topMatchedPrograms.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500">
                {isLoading
                  ? 'Loading matched scholarships...'
                  : 'No eligible scholarship matches yet. Update your academic profile or browse all open programs.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topMatchedPrograms.map((program) => (
                  <div
                    key={program.id}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-primary">
                          {program.matchScore}% Match
                        </span>
                        <span className="text-xs font-semibold text-emerald-700">
                          {formatAllowance(program)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          · Deadline {formatShortDate(program.applicationEnd)}
                        </span>
                      </div>
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {program.title}
                      </h3>
                      <p className="truncate text-xs text-slate-500">
                        {program.providerName}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('/student/scholarships')}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        program.applied
                          ? 'border border-slate-200 bg-slate-50 text-slate-600'
                          : 'bg-primary text-white hover:bg-primary/90'
                      }`}
                    >
                      {program.applied ? 'Applied' : 'View & Apply'}
                      {!program.applied && <ArrowRight size={12} />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side Column */}
        <div className="space-y-6 xl:col-span-4">
          {/* Quick Access Tiles */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Quick Access
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {quickAccessCards.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`flex flex-col items-start justify-between rounded-xl p-3.5 text-left transition-transform hover:-translate-y-0.5 ${item.bg}`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.iconBg}`}
                    >
                      <Icon size={16} />
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-bold leading-tight">
                        {item.label}
                      </p>
                      <p className={`mt-0.5 text-[11px] ${item.subText}`}>
                        {item.sublabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Applications */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h2 className="text-base font-bold text-slate-900">
                Recent Applications
              </h2>
              <button
                type="button"
                onClick={() => navigate('/student/applications')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
                aria-label="View all applications"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            {isLoading ? (
              <div className="flex h-36 items-center justify-center text-xs text-slate-500">
                Loading applications...
              </div>
            ) : recentApps.length === 0 ? (
              <div className="flex h-36 items-center justify-center px-5 text-center text-xs text-slate-400">
                You have not submitted any applications yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentApps.map((app) => {
                  const badge = getStatusBadgeProps(app.status);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => navigate('/student/applications')}
                      className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50/80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {app.scholarshipTitle}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {app.providerName} · {formatShortDate(app.submittedAt)}
                        </p>
                      </div>
                      <StatusBadge label={badge.label} tone={badge.tone} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Profile Readiness Card */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Profile Readiness
                </h2>
                <p className="text-xs text-slate-500">
                  Used for scholarship matching &amp; TOR verification
                </p>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-primary">
                {readinessPercent}%
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${readinessPercent}%` }}
              />
            </div>

            <ul className="mt-4 space-y-2">
              {readinessChecklist.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between text-xs"
                >
                  <span
                    className={
                      item.done ? 'font-medium text-slate-700' : 'text-slate-400'
                    }
                  >
                    {item.label}
                  </span>
                  {item.done ? (
                    <CheckCircle2 size={15} className="text-emerald-600" />
                  ) : (
                    <Circle size={15} className="text-slate-300" />
                  )}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => navigate('/student/settings')}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              {completedChecklistCount === readinessChecklist.length
                ? 'Update Academic Profile'
                : 'Complete Profile'}
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboardPage;
