import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LoaderCircle,
  MoreVertical,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import ConfirmModal from '../../components/ui/ConfirmModal';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import { StatsGrid, type StatItem } from '../../components/ui/StatsCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { API_BASE_URL } from '../../config/constants';
import {
  archiveApi,
  type ArchiveAccountSummaryItem,
  type ArchiveStats,
} from '../../config/api/archive.api';
import { providerApi } from '../../config/api/provider.api';
import { studentApi } from '../../config/api/student.api';

type ArchiveTab = 'ARCHIVED' | 'RECENTLY_DELETED';

const PAGE_SIZE = 6;
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const EMPTY_STATS: ArchiveStats = {
  archivedCount: 0,
  recentlyDeletedCount: 0,
  archivedThisMonthCount: 0,
  deletedThisMonthCount: 0,
};

const toTitleCase = (value: string) =>
  value
    .trim()
    .replace(/\S+/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || 'AC';

const resolveAvatarSrc = (avatarUrl: string | null) => {
  if (!avatarUrl) return null;
  return avatarUrl.startsWith('/') ? `${API_ORIGIN}${avatarUrl}` : avatarUrl;
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

/** Admin page for reviewing, restoring, or permanently deleting archived and soft-deleted accounts. */
const ArchiveManagementPage = () => {
  const [archiveTab, setArchiveTab] = useState<ArchiveTab>('ARCHIVED');
  const [statsData, setStatsData] = useState<ArchiveStats>(EMPTY_STATS);
  const [accounts, setAccounts] = useState<ArchiveAccountSummaryItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [failedAvatarIds, setFailedAvatarIds] = useState<Record<number, boolean>>({});
  const [openMenu, setOpenMenu] = useState<{
    row: ArchiveAccountSummaryItem;
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'restore' | 'temporary-delete' | 'permanent-delete';
    row: ArchiveAccountSummaryItem;
  } | null>(null);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: FeedbackVariant;
    title: string;
    message: string;
  } | null>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setCurrentPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: globalThis.MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (actionMenuRef.current?.contains(target)) return;
      if (target?.closest('[data-archive-menu-trigger="true"]')) return;
      setOpenMenu(null);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    const handleScroll = () => setOpenMenu(null);

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [openMenu]);

  const fetchArchiveData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [statsRes, tableRes] = await Promise.all([
        archiveApi.getStats(),
        archiveApi.getTable({
          page: currentPage,
          size: PAGE_SIZE,
          state: archiveTab,
          search: debouncedSearch,
        }),
      ]);

      if (statsRes.data) {
        setStatsData(statsRes.data);
      }
      if (tableRes.data) {
        setAccounts(tableRes.data.content);
        setTotalElements(tableRes.data.totalElements);
        setTotalPages(Math.max(1, tableRes.data.totalPages));
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load archived accounts.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [archiveTab, currentPage, debouncedSearch]);

  useEffect(() => {
    void fetchArchiveData();
  }, [fetchArchiveData]);

  const toggleActionMenu = (
    event: MouseEvent<HTMLButtonElement>,
    row: ArchiveAccountSummaryItem
  ) => {
    if (openMenu?.row.userId === row.userId) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 196;
    const menuHeight = 108;
    const openUp =
      window.innerHeight - rect.bottom < menuHeight && rect.top > menuHeight;
    const left = Math.max(
      12,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12)
    );
    const top = openUp ? rect.top - 6 : rect.bottom + 6;
    setOpenMenu({ row, top, left, openUp });
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;

    const { type, row } = confirmAction;
    const displayName = toTitleCase(row.name);
    setIsConfirmingAction(true);
    try {
      if (type === 'restore') {
        if (row.role === 'PROVIDER') {
          await providerApi.restore(row.userId);
        } else {
          await studentApi.restore(row.userId);
        }
      } else if (type === 'temporary-delete') {
        if (row.role === 'PROVIDER') {
          await providerApi.temporaryDelete(row.userId);
        } else {
          await studentApi.temporaryDelete(row.userId);
        }
      } else if (row.role === 'PROVIDER') {
        await providerApi.permanentDelete(row.userId);
      } else {
        await studentApi.permanentDelete(row.userId);
      }

      setConfirmAction(null);
      await fetchArchiveData();
      setFeedback({
        variant: 'success',
        title:
          type === 'restore'
            ? 'Account Restored'
            : type === 'temporary-delete'
              ? 'Account Moved to Recently Deleted'
              : 'Account Permanently Deleted',
        message:
          type === 'restore'
            ? `${displayName} has been restored to active status.`
            : type === 'temporary-delete'
              ? `${displayName} has been moved to Recently deleted.`
              : `${displayName} has been permanently deleted.`,
      });
    } catch (error) {
      setConfirmAction(null);
      setFeedback({
        variant: 'error',
        title:
          type === 'restore'
            ? 'Restore Failed'
            : type === 'temporary-delete'
              ? 'Delete Failed'
              : 'Permanent Delete Failed',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to complete the requested action.',
      });
    } finally {
      setIsConfirmingAction(false);
    }
  };

  const stats: StatItem[] = [
    {
      label: 'Archived accounts',
      value: statsData.archivedCount,
      sublabel: 'Providers and students',
      icon: Archive,
    },
    {
      label: 'Recently deleted',
      value: statsData.recentlyDeletedCount,
      sublabel: 'Temporarily removed accounts',
      icon: Clock3,
    },
    {
      label: 'Archived this month',
      value: statsData.archivedThisMonthCount,
      sublabel: 'Providers and students',
      icon: CalendarDays,
    },
    {
      label: 'Deleted this month',
      value: statsData.deletedThisMonthCount,
      sublabel: 'Recent & permanent deletes',
      icon: Trash2,
    },
  ];

  const showFrom = totalElements === 0 ? 0 : currentPage * PAGE_SIZE + 1;
  const showTo = Math.min((currentPage + 1) * PAGE_SIZE, totalElements);
  const showRemainingDays = archiveTab === 'RECENTLY_DELETED';
  const tableColumnCount = showRemainingDays ? 6 : 5;
  const placeholderCount = Math.max(0, PAGE_SIZE - accounts.length);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Archive
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Review, restore, or permanently delete archived and recently deleted accounts.
        </p>
      </header>

      <StatsGrid items={stats} />

      <div
        className="flex items-center gap-6 border-b border-slate-200"
        role="tablist"
        aria-label="Archive categories"
      >
        {[
          {
            key: 'ARCHIVED' as const,
            label: 'Archived',
            count: statsData.archivedCount,
          },
          {
            key: 'RECENTLY_DELETED' as const,
            label: 'Recently deleted',
            count: statsData.recentlyDeletedCount,
          },
        ].map((tab) => {
          const isActive = archiveTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setArchiveTab(tab.key);
                setCurrentPage(0);
              }}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1 py-2.5 text-sm font-semibold transition-colors ${isActive
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${isActive
                    ? 'bg-blue-50 text-primary'
                    : 'bg-slate-100 text-slate-500'
                  }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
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
        <div className="p-4 sm:px-5">
          <div className="flex w-full items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 sm:w-72">
            <Search size={15} className="shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search account name or email..."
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Account</th>
                <th className="px-5 py-3">Account Type</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
                {showRemainingDays && (
                  <th className="px-5 py-3">Remaining Days</th>
                )}
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={tableColumnCount}
                    style={{ height: `${PAGE_SIZE * 56}px` }}
                    className="px-5 text-center align-middle text-slate-500"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle size={16} className="animate-spin text-primary" />
                      Loading accounts...
                    </span>
                  </td>
                </tr>
              ) : accounts.length === 0 ? (
                <tr>
                  <td
                    colSpan={tableColumnCount}
                    style={{ height: `${PAGE_SIZE * 56}px` }}
                    className="px-5 text-center align-middle text-slate-400"
                  >
                    {archiveTab === 'ARCHIVED'
                      ? 'No archived accounts found.'
                      : 'No recently deleted accounts found.'}
                  </td>
                </tr>
              ) : (
                <>
                  {accounts.map((row) => {
                    const displayName = toTitleCase(row.name);
                    const isProvider = row.role === 'PROVIDER';
                    const isRecentlyDeleted = row.state === 'RECENTLY_DELETED';
                    const avatarSrc = resolveAvatarSrc(row.avatarUrl);

                    return (
                      <tr
                        key={row.userId}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5 align-middle">
                          <div className="flex items-center gap-3">
                            {avatarSrc && !failedAvatarIds[row.userId] ? (
                              <img
                                src={avatarSrc}
                                alt={displayName}
                                onError={() =>
                                  setFailedAvatarIds((prev) => ({
                                    ...prev,
                                    [row.userId]: true,
                                  }))
                                }
                                className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                              />
                            ) : (
                              <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${isProvider
                                    ? 'border-blue-100 bg-blue-50 text-primary'
                                    : 'border-slate-200 bg-slate-100 text-slate-700'
                                  }`}
                              >
                                {getInitials(displayName)}
                              </div>
                            )}
                            <div className="min-w-0 max-w-[220px]">
                              <p
                                title={displayName}
                                className="truncate font-semibold text-slate-900"
                              >
                                {displayName}
                              </p>
                              <p
                                title={row.email}
                                className="truncate text-xs text-slate-500"
                              >
                                {row.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 align-middle">
                          <span className="whitespace-nowrap text-sm font-medium text-slate-700">
                            {isProvider ? 'Provider' : 'Student'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 align-middle">
                          <StatusBadge
                            label={isRecentlyDeleted ? 'Recently deleted' : 'Archived'}
                            tone={isRecentlyDeleted ? 'danger' : 'warning'}
                          />
                        </td>
                        <td className="px-5 py-3.5 align-middle whitespace-nowrap text-slate-600">
                          {formatDate(row.changedAt)}
                        </td>
                        {showRemainingDays && (
                          <td className="px-5 py-3.5 align-middle whitespace-nowrap">
                            {row.remainingDays !== null ? (
                              <span
                                className={`font-medium ${row.remainingDays <= 7
                                    ? 'text-red-600'
                                    : 'text-slate-600'
                                  }`}
                              >
                                {row.remainingDays === 1
                                  ? '1 day'
                                  : `${row.remainingDays} days`}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        )}
                        <td className="px-5 py-3.5 align-middle text-right">
                          <button
                            type="button"
                            data-archive-menu-trigger="true"
                            aria-label={`Actions for ${displayName}`}
                            aria-expanded={openMenu?.row.userId === row.userId}
                            onClick={(event) => toggleActionMenu(event, row)}
                            className="inline-flex cursor-pointer rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                          >
                            <MoreVertical size={17} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {Array.from({ length: placeholderCount }, (_, index) => (
                    <tr
                      key={`empty-slot-${index}`}
                      aria-hidden="true"
                      className="h-14"
                    >
                      <td colSpan={tableColumnCount} className="p-0" />
                    </tr>
                  ))}
                </>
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

      {openMenu &&
        createPortal(
          <div
            ref={actionMenuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: openMenu.top,
              left: openMenu.left,
              transform: openMenu.openUp ? 'translateY(-100%)' : undefined,
            }}
            className="z-[70] w-48 rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenu.row;
                setOpenMenu(null);
                setConfirmAction({ type: 'restore', row: target });
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw size={15} className="text-emerald-600" />
              Restore Account
            </button>
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenu.row;
                setOpenMenu(null);
                setConfirmAction({
                  type:
                    target.state === 'ARCHIVED'
                      ? 'temporary-delete'
                      : 'permanent-delete',
                  row: target,
                });
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={15} className="text-red-500" />
              {openMenu.row.state === 'ARCHIVED'
                ? 'Delete Account'
                : 'Delete Permanently'}
            </button>
          </div>,
          document.body
        )}

      <ConfirmModal
        open={Boolean(confirmAction)}
        variant={confirmAction?.type === 'restore' ? 'success' : 'danger'}
        title={
          confirmAction?.type === 'permanent-delete'
            ? 'Permanently Delete Account?'
            : confirmAction?.type === 'temporary-delete'
              ? 'Delete Account?'
              : 'Restore Account?'
        }
        message={
          confirmAction
            ? confirmAction.type === 'permanent-delete'
              ? `Are you sure you want to permanently delete ${toTitleCase(confirmAction.row.name)}? This action cannot be undone.`
              : confirmAction.type === 'temporary-delete'
                ? `Are you sure you want to delete ${toTitleCase(confirmAction.row.name)}? It will be moved to Recently deleted.`
                : `Are you sure you want to restore ${toTitleCase(confirmAction.row.name)} back to active status?`
            : ''
        }
        confirmLabel={
          confirmAction?.type === 'permanent-delete'
            ? 'Delete permanently'
            : confirmAction?.type === 'temporary-delete'
              ? 'Delete'
              : 'Restore'
        }
      isConfirming={isConfirmingAction}
      onConfirm={() => void handleConfirmAction()}
      onClose={() => {
        if (!isConfirmingAction) setConfirmAction(null);
      }}
      />

      <FeedbackModal
        open={Boolean(feedback)}
        variant={feedback?.variant ?? 'success'}
        title={feedback?.title ?? ''}
        message={feedback?.message ?? ''}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
};

export { ArchiveManagementPage };
export default ArchiveManagementPage;
