import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  PlusCircle,
  Users,
} from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import { TrendPanel } from '../../components/reports/TrendPanel';
import { CHART_COLORS } from '../../components/reports/ChartColors';
import bannerSvg from '../../assets/escholar-banner-.svg';
import {
  providerSettingsApi,
  type ProviderProfileData,
} from '../../config/api/providerSettings.api';
import {
  providerApplicationApi,
  providerScholarshipApi,
  type ProviderApplicationStats,
  type ProviderApplicationSummary,
  type ProviderScholarshipKpi,
  type ProviderScholarshipSummary,
} from '../../config/api/scholarship.api';
import { PROVIDER_PROFILE_UPDATED_EVENT } from '../../layouts/Sidebar';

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

const getProgramBadge = (
  status: string
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } => {
  switch (status.toUpperCase()) {
    case 'PUBLISHED':
      return { label: 'Published', tone: 'success' };
    case 'CLOSED':
      return { label: 'Closed', tone: 'danger' };
    default:
      return { label: 'Draft', tone: 'neutral' };
  }
};

const getApplicationBadge = (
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

/** Provider dashboard displaying program KPIs, recent applicants, and 7-day applicant trends. */
const ProviderDashboardPage = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ProviderProfileData | null>(null);
  const [scholarshipKpis, setScholarshipKpis] =
    useState<ProviderScholarshipKpi | null>(null);
  const [scholarships, setScholarships] = useState<
    ProviderScholarshipSummary[]
  >([]);
  const [appStats, setAppStats] = useState<ProviderApplicationStats | null>(
    null
  );
  const [allApplicants, setAllApplicants] = useState<
    ProviderApplicationSummary[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    try {
      const [profileRes, kpiRes, listRes, appStatsRes, appsRes] =
        await Promise.all([
          providerSettingsApi.getProfile().catch(() => null),
          providerScholarshipApi.getKpis().catch(() => null),
          providerScholarshipApi.listScholarships().catch(() => null),
          providerApplicationApi.getStats().catch(() => null),
          providerApplicationApi.listApplications().catch(() => null),
        ]);
      if (profileRes?.data) setProfile(profileRes.data);
      if (kpiRes?.data) setScholarshipKpis(kpiRes.data);
      if (listRes?.data) setScholarships(listRes.data);
      if (appStatsRes?.data) setAppStats(appStatsRes.data);
      if (appsRes?.data) setAllApplicants(appsRes.data);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();

    const handleProfileUpdated = (event: Event) => {
      const custom = event as CustomEvent<ProviderProfileData | undefined>;
      if (custom.detail) {
        setProfile(custom.detail);
      } else {
        void loadDashboard();
      }
    };
    window.addEventListener(
      PROVIDER_PROFILE_UPDATED_EVENT,
      handleProfileUpdated
    );
    return () => {
      window.removeEventListener(
        PROVIDER_PROFILE_UPDATED_EVENT,
        handleProfileUpdated
      );
    };
  }, [loadDashboard]);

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

  const slotTotals = useMemo(() => {
    return scholarships.reduce(
      (acc, item) => ({
        filled: acc.filled + (item.filledSlots ?? 0),
        total: acc.total + (item.slotsAvailable ?? 0),
      }),
      { filled: 0, total: 0 }
    );
  }, [scholarships]);

  const kpiCards = useMemo(
    () => [
      {
        label: 'Published Programs',
        value: isLoading ? '—' : (scholarshipKpis?.publishedPrograms ?? 0),
        sublabel: `${scholarshipKpis?.draftPrograms ?? 0} drafts · ${scholarships.length} total`,
        icon: BookOpen,
        highlight: true,
      },
      {
        label: 'Total Applicants',
        value: isLoading ? '—' : (appStats?.totalApplicants ?? 0),
        sublabel: 'Across active programs',
        icon: Users,
        highlight: false,
      },
      {
        label: 'Under Review',
        value: isLoading ? '—' : (appStats?.underReview ?? 0),
        sublabel: 'Awaiting your decision',
        icon: Clock,
        highlight: false,
      },
      {
        label: 'Active Scholars',
        value: isLoading ? '—' : (appStats?.approved ?? 0),
        sublabel:
          slotTotals.total > 0
            ? `${slotTotals.filled} / ${slotTotals.total} slots filled`
            : 'Approved beneficiaries',
        icon: GraduationCap,
        highlight: false,
      },
    ],
    [appStats, isLoading, scholarshipKpis, scholarships.length, slotTotals]
  );

  const quickAccessCards = useMemo(
    () => [
      {
        label: 'Programs',
        sublabel: `${scholarships.length} scholarships`,
        path: '/provider/programs',
        icon: BookOpen,
        bg: 'bg-primary text-white',
        iconBg: 'bg-white/15 text-white',
        subText: 'text-blue-100',
      },
      {
        label: 'New Grant',
        sublabel: 'Create scholarship',
        path: '/provider/programs/create',
        icon: PlusCircle,
        bg: 'bg-amber-500 text-white',
        iconBg: 'bg-white/20 text-white',
        subText: 'text-amber-50',
      },
      {
        label: 'Pipeline',
        sublabel: `${appStats?.underReview ?? 0} to review`,
        path: '/provider/applicants',
        icon: FileText,
        bg: 'bg-slate-800 text-white',
        iconBg: 'bg-white/15 text-white',
        subText: 'text-slate-300',
      },
      {
        label: 'Scholars',
        sublabel: `${appStats?.approved ?? 0} approved`,
        path: '/provider/scholars',
        icon: GraduationCap,
        bg: 'bg-sky-600 text-white',
        iconBg: 'bg-white/15 text-white',
        subText: 'text-sky-100',
      },
    ],
    [appStats, scholarships.length]
  );

  const pipelineBreakdown = useMemo(() => {
    const total = appStats?.totalApplicants ?? 0;
    const pct = (count: number) =>
      total > 0 ? Math.round((count / total) * 100) : 0;
    return [
      {
        label: 'Under Review',
        count: appStats?.underReview ?? 0,
        pct: pct(appStats?.underReview ?? 0),
        bar: 'bg-amber-500',
      },
      {
        label: 'Approved Scholars',
        count: appStats?.approved ?? 0,
        pct: pct(appStats?.approved ?? 0),
        bar: 'bg-emerald-600',
      },
      {
        label: 'Rejected',
        count: appStats?.rejected ?? 0,
        pct: pct(appStats?.rejected ?? 0),
        bar: 'bg-rose-500',
      },
    ];
  }, [appStats]);

  const topPrograms = useMemo(() => scholarships.slice(0, 4), [scholarships]);

  const recentApplicants = useMemo(
    () => allApplicants.slice(0, 4),
    [allApplicants]
  );

  const { last7DaysTrend, trendRangeLabel } = useMemo(() => {
    const countsByDateKey = new Map<string, number>();
    for (const app of allApplicants) {
      if (!app.submittedAt) continue;
      const d = new Date(app.submittedAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      countsByDateKey.set(key, (countsByDateKey.get(key) ?? 0) + 1);
    }

    const days: Array<{ label: string; applications: number }> = [];
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 6);

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      days.push({
        label,
        applications: countsByDateKey.get(key) ?? 0,
      });
    }

    const fmt = (d: Date) =>
      d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    return {
      last7DaysTrend: days,
      trendRangeLabel: `${fmt(startDate)} – ${fmt(today)}`,
    };
  }, [allApplicants]);

  return (
    <div className="space-y-5">
      {/* Main 2-Column Dashboard Grid (matching Admin & Student Dashboards) */}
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
                Hello,{' '}
                {profile?.representativeName?.trim() ||
                  profile?.organizationName?.trim() ||
                  'Provider'}
                !
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Welcome back! Here&apos;s your scholarship programs and
                applicant overview for today.
              </p>

              <div className="mt-4 flex flex-col gap-1.5 text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays size={15} className="shrink-0 text-primary" />
                  {todayFormatted}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Building2 size={15} className="shrink-0 text-primary" />
                  {profile?.organizationName || 'Provider Portal'}
                  {profile?.designation ? ` · ${profile.designation}` : ''}
                </span>
              </div>
            </div>
          </section>

          {/* 4 KPI Cards */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Program Overview
              </h2>
              <button
                type="button"
                onClick={() => navigate('/provider/programs')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                All programs <ArrowRight size={13} />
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

          {/* Scholarship Programs List */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Scholarship Programs
                </h2>
                <p className="text-xs text-slate-500">
                  Your recent grants, slot capacity, and applicant counts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/provider/programs')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                View all <ArrowRight size={13} />
              </button>
            </div>

            {topPrograms.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500">
                {isLoading
                  ? 'Loading scholarship programs...'
                  : 'No scholarship programs created yet. Click "New Grant" to publish one.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topPrograms.map((program) => {
                  const badge = getProgramBadge(program.status);
                  return (
                    <button
                      key={program.id}
                      type="button"
                      onClick={() =>
                        navigate(`/provider/programs/${program.id}`)
                      }
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {program.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {program.filledSlots}/
                          {program.slotsAvailable ?? '—'} slots ·{' '}
                          {program.applicantCount} applicants · Deadline{' '}
                          {formatShortDate(program.applicationEnd)}
                        </p>
                      </div>
                      <StatusBadge label={badge.label} tone={badge.tone} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 7-Day Applicants Trend */}
          <TrendPanel
            title="Last 7 Days Applicants"
            description="Daily student applications across your programs"
            rangeLabel={trendRangeLabel}
            data={last7DaysTrend}
            series={[
              {
                key: 'applications',
                label: 'Applicants',
                color: CHART_COLORS.primary,
              },
            ]}
            valueNoun="applications"
            isLoading={isLoading}
            height={220}
          />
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

          {/* Recent Applicants */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <h2 className="text-base font-bold text-slate-900">
                Recent Applicants
              </h2>
              <button
                type="button"
                onClick={() => navigate('/provider/applicants')}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
                aria-label="View all applicants"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            {isLoading ? (
              <div className="flex h-36 items-center justify-center text-xs text-slate-500">
                Loading applicants...
              </div>
            ) : recentApplicants.length === 0 ? (
              <div className="flex h-36 items-center justify-center px-5 text-center text-xs text-slate-400">
                No student applications submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentApplicants.map((app) => {
                  const badge = getApplicationBadge(app.status);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => navigate(`/provider/applicants/${app.id}`)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50/80"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {app.studentName}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {app.scholarshipTitle} ·{' '}
                          {formatShortDate(app.submittedAt)}
                        </p>
                      </div>
                      <StatusBadge label={badge.label} tone={badge.tone} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pipeline Breakdown */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Applicant Pipeline
                </h2>
                <p className="text-xs text-slate-500">
                  Current evaluation status breakdown
                </p>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-primary">
                {appStats?.totalApplicants ?? 0} total
              </span>
            </div>

            <div className="mt-4 space-y-3.5">
              {pipelineBreakdown.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {item.label}
                    </span>
                    <span className="font-bold text-slate-900">
                      {item.count}{' '}
                      <span className="font-normal text-slate-400">
                        ({item.pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${item.bar} transition-all duration-300`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderDashboardPage;
