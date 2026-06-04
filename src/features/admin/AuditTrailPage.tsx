import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  LoaderCircle,
  Search,
  X,
} from 'lucide-react';
import {
  auditLogApi,
  type AuditLogSummaryItem,
} from '../../config/api/auditLog.api';

type AuditRoleFilter = 'all' | 'admin' | 'provider' | 'student';

const PAGE_SIZE = 6;

const ROLE_TABS: { key: AuditRoleFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'admin', label: 'Admin' },
  { key: 'provider', label: 'Provider' },
  { key: 'student', label: 'Student' },
];

const ACTION_LABELS: Record<string, string> = {
  CREATE_PROVIDER: 'Created provider account',
  UPDATE_PROVIDER: 'Updated provider account',
  LOCK_PROVIDER: 'Locked provider account',
  ARCHIVE_PROVIDER: 'Archived provider account',
  TEMP_DELETE_PROVIDER: 'Temporarily deleted provider account',
  PERMANENT_DELETE_PROVIDER: 'Permanently deleted provider account',
  RESTORE_PROVIDER: 'Restored provider account',
  LOCK_STUDENT: 'Locked student account',
  ARCHIVE_STUDENT: 'Archived student account',
  TEMP_DELETE_STUDENT: 'Temporarily deleted student account',
  PERMANENT_DELETE_STUDENT: 'Permanently deleted student account',
  RESTORE_STUDENT: 'Restored student account',
};

const formatAction = (action: string) => {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const readable = action.replace(/_/g, ' ').toLowerCase();
  return readable.charAt(0).toUpperCase() + readable.slice(1);
};

const formatRoleBadge = (
  actorRole: string | null
): { label: string; style: string } => {
  const upper = (actorRole ?? 'SYSTEM').toUpperCase();
  if (upper === 'ADMIN') {
    return {
      label: 'Admin',
      style: 'border border-blue-200/80 bg-blue-50 text-primary',
    };
  }
  if (upper === 'PROVIDER') {
    return {
      label: 'Provider',
      style: 'border border-sky-200/80 bg-sky-50 text-sky-700',
    };
  }
  if (upper === 'STUDENT') {
    return {
      label: 'Student',
      style: 'border border-emerald-200/80 bg-emerald-50 text-emerald-700',
    };
  }
  return {
    label: 'System',
    style: 'border border-slate-200 bg-slate-100 text-slate-600',
  };
};

const toTitleCase = (value: string) =>
  value
    .trim()
    .replace(/\S+/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());

const getInitials = (label: string) => {
  const cleaned = label.split('@')[0].trim();
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase() || 'SY';
};

const formatTimestamp = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${datePart} · ${timePart}`;
};

/** Admin audit trail page with search, role filtering, pagination, and CSV export. */
const AuditTrailPage = () => {
  const [logs, setLogs] = useState<AuditLogSummaryItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<AuditRoleFilter>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setCurrentPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await auditLogApi.getTable({
        page: currentPage,
        size: PAGE_SIZE,
        search: debouncedSearch,
        role: roleFilter,
      });
      const pageData = response.data;
      if (pageData) {
        setLogs(pageData.content);
        setTotalElements(pageData.totalElements);
        setTotalPages(Math.max(1, pageData.totalPages));
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load activity audit logs.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearch, roleFilter]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const handleExport = async () => {
    setIsExporting(true);
    setErrorMessage('');
    try {
      const blob = await auditLogApi.exportCsv({
        search: debouncedSearch,
        role: roleFilter,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'audit-logs.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to export audit logs.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const showFrom = totalElements === 0 ? 0 : currentPage * PAGE_SIZE + 1;
  const showTo = Math.min((currentPage + 1) * PAGE_SIZE, totalElements);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Activity audit trail
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Every administrative action recorded on the platform.
          </p>
        </div>
        <button
          type="button"
          disabled={isExporting}
          onClick={() => void handleExport()}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isExporting ? (
            <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <Download size={15} aria-hidden="true" />
          )}
          {isExporting ? 'Exporting…' : 'Export log'}
        </button>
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

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="flex w-full items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 sm:w-72">
            <Search size={15} className="shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search actor, action, or record..."
              className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="inline-flex w-fit rounded-lg bg-slate-100 p-1">
            {ROLE_TABS.map((tab) => {
              const active = roleFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setRoleFilter(tab.key);
                    setCurrentPage(0);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Performed By</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle size={16} className="animate-spin text-primary" />
                      Loading audit logs...
                    </span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                    No matching audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((row) => {
                  const roleBadge = formatRoleBadge(row.actorRole);
                  const actionLabel = formatAction(row.action);
                  const actorName = toTitleCase(row.performedBy);
                  const actorEmail =
                    row.performedByEmail &&
                    row.performedByEmail.toLowerCase() !==
                      row.performedBy.toLowerCase()
                      ? row.performedByEmail
                      : null;

                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-100 bg-blue-50 text-xs font-bold text-primary">
                            {getInitials(actorName)}
                          </div>
                          <div className="min-w-0 max-w-[200px]">
                            <p
                              title={actorName}
                              className="truncate font-semibold text-slate-900"
                            >
                              {actorName}
                            </p>
                            {actorEmail && (
                              <p
                                title={actorEmail}
                                className="truncate text-xs text-slate-500"
                              >
                                {actorEmail}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          title={actionLabel}
                          className="block max-w-[260px] truncate text-slate-700"
                        >
                          {actionLabel}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadge.style}`}
                        >
                          {roleBadge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-right text-slate-500">
                        {formatTimestamp(row.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500 sm:flex-row">
          <p>
            Showing <span className="font-semibold text-slate-700">{showFrom}</span> to{' '}
            <span className="font-semibold text-slate-700">{showTo}</span> of{' '}
            <span className="font-semibold text-slate-700">{totalElements}</span> entries
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 0 || isLoading}
              onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
              aria-label="Previous page"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-primary px-2.5 font-semibold text-white">
              {currentPage + 1}
            </span>
            <button
              type="button"
              disabled={currentPage + 1 >= totalPages || isLoading}
              onClick={() =>
                setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))
              }
              aria-label="Next page"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditTrailPage;
