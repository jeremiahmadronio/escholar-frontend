import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Calendar,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { StatsGrid, type StatItem } from '../../components/ui/StatsCard';
import { TrendPanel } from '../../components/reports/TrendPanel';
import { CHART_COLORS } from '../../components/reports/ChartColors';
import {
  reportsApi,
  type AdminReportsOverview,
} from '../../config/api/reports.api';

type PresetKey = '30d' | '3m' | '6m' | 'year' | 'custom';

const toIsoDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPresetRange = (preset: Exclude<PresetKey, 'custom'>) => {
  const today = new Date();
  const endDate = toIsoDate(today);

  if (preset === '30d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { startDate: toIsoDate(start), endDate };
  }

  if (preset === '3m') {
    const start = new Date(today.getFullYear(), today.getMonth() - 2, 1);
    return { startDate: toIsoDate(start), endDate };
  }

  if (preset === 'year') {
    const start = new Date(today.getFullYear(), 0, 1);
    return { startDate: toIsoDate(start), endDate };
  }

  // Default: Last 6 months (inclusive of current month)
  const start = new Date(today.getFullYear(), today.getMonth() - 5, 1);
  return { startDate: toIsoDate(start), endDate };
};

const PRESET_OPTIONS: { key: Exclude<PresetKey, 'custom'>; label: string }[] = [
  { key: '30d', label: 'Last 30 Days' },
  { key: '3m', label: 'Last 3 Months' },
  { key: '6m', label: 'Last 6 Months' },
  { key: 'year', label: 'This Year' },
];

/** Admin reports page with date-range filtering and user growth trend charts. */
const AdminReportsPage = () => {
  const defaultRange = getPresetRange('6m');
  const [preset, setPreset] = useState<PresetKey>('6m');
  const [startDate, setStartDate] = useState(defaultRange.startDate);
  const [endDate, setEndDate] = useState(defaultRange.endDate);
  const [overview, setOverview] = useState<AdminReportsOverview | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const fetchReport = useCallback(async (start: string, end: string) => {
    if (start && end && start > end) {
      setErrorMessage('Start date must not be after end date.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await reportsApi.getOverview({
        startDate: start,
        endDate: end,
      });
      if (response.data) {
        setOverview(response.data);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load admin report metrics.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchReport(startDate, endDate);
  }, [fetchReport, startDate, endDate]);

  const handleSelectPreset = (key: Exclude<PresetKey, 'custom'>) => {
    const next = getPresetRange(key);
    setPreset(key);
    setStartDate(next.startDate);
    setEndDate(next.endDate);
  };

  const kpis = overview?.kpis;
  const newStudents = kpis?.newStudents ?? 0;
  const newProviders = kpis?.newProviders ?? 0;
  const newUsers = kpis?.newUsers || newStudents + newProviders;

  const stats: StatItem[] = [
    {
      label: 'New Users',
      value: isLoading && !kpis ? '—' : newUsers,
      sublabel: 'Registered in selected period',
      icon: UserPlus,
    },
    {
      label: 'New Students',
      value: isLoading && !kpis ? '—' : newStudents,
      sublabel: 'Student sign-ups',
      icon: Users,
    },
    {
      label: 'New Providers',
      value: isLoading && !kpis ? '—' : newProviders,
      sublabel: 'Organization accounts',
      icon: Building2,
    },
    {
      label: 'Active Accounts',
      value: isLoading && !kpis ? '—' : (kpis?.totalActiveUsers ?? 0),
      sublabel: 'Active students & providers',
      icon: UserCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Reports
        </h1>
        <p className="text-sm text-slate-500">
          Monitor student and provider registration growth across custom date ranges.
        </p>
      </div>

      {/* Date Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_OPTIONS.map((option) => {
            const isActive = preset === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => handleSelectPreset(option.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-primary text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
            <Calendar size={14} className="shrink-0 text-slate-400" />
            <span className="font-medium text-slate-500">From</span>
            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              max={endDate}
              onChange={(event) => {
                setPreset('custom');
                setStartDate(event.target.value);
              }}
              className="bg-transparent text-xs font-medium text-slate-800 outline-none"
            />
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
            <Calendar size={14} className="shrink-0 text-slate-400" />
            <span className="font-medium text-slate-500">To</span>
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              min={startDate}
              onChange={(event) => {
                setPreset('custom');
                setEndDate(event.target.value);
              }}
              className="bg-transparent text-xs font-medium text-slate-800 outline-none"
            />
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{errorMessage}</p>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            className="rounded p-1 hover:bg-red-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <StatsGrid items={stats} />

      {/* User Registrations Trend (Students vs Providers on one chart) */}
      <TrendPanel
        title="User Registrations Trend"
        description={
          overview?.granularity === 'DAILY'
            ? 'Daily student and provider sign-ups'
            : 'Monthly student and provider sign-ups'
        }
        rangeLabel={overview?.rangeLabel}
        data={(overview?.userGrowthTrend ?? []).map((item) => ({
          label: item.label,
          students: item.students,
          providers: item.providers,
        }))}
        series={[
          {
            key: 'students',
            label: 'Students',
            color: CHART_COLORS.primary,
          },
          {
            key: 'providers',
            label: 'Providers',
            color: CHART_COLORS.amber,
          },
        ]}
        valueNoun="registrations"
        isLoading={isLoading}
      />
    </div>
  );
};

export default AdminReportsPage;
