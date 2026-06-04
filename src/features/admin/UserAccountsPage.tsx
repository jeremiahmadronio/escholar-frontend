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
  ChevronLeft,
  ChevronRight,
  Eye,
  LoaderCircle,
  MoreVertical,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ConfirmModal from '../../components/ui/ConfirmModal';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import StatusBadge from '../../components/ui/StatusBadge';
import { studentApi, type StudentSummaryItem } from '../../config/api/student.api';

type LoginMethodFilter = 'ALL' | 'MANUAL' | 'GOOGLE';

const PAGE_SIZE = 6;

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
    .join('') || 'ST';

const formatDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

const formatLastActive = (iso: string | null) => {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;

  return formatDate(iso);
};

const statusBadgeProps = (
  status: string
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } => {
  switch (status) {
    case 'ACTIVE':
      return { label: 'Active', tone: 'success' };
    case 'LOCK':
      return { label: 'Locked', tone: 'danger' };
    case 'INACTIVE':
      return { label: 'Disabled', tone: 'warning' };
    case 'PENDING':
      return { label: 'Pending', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
};

/** Admin page for managing student accounts, login methods, and account status actions. */
const UserAccountsPage = () => {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentSummaryItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loginMethod, setLoginMethod] = useState<LoginMethodFilter>('ALL');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<number, boolean>>({});
  const [openMenu, setOpenMenu] = useState<{
    row: StudentSummaryItem;
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'archive' | 'delete';
    row: StudentSummaryItem;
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
      if (target?.closest('[data-student-menu-trigger="true"]')) return;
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

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await studentApi.getTable({
        page: currentPage,
        size: PAGE_SIZE,
        search: debouncedSearch,
        loginMethod,
      });
      const pageData = response.data;
      if (pageData) {
        setStudents(pageData.content);
        setTotalElements(pageData.totalElements);
        setTotalPages(Math.max(1, pageData.totalPages));
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load student accounts.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearch, loginMethod]);

  useEffect(() => {
    void fetchStudents();
  }, [fetchStudents]);

  const toggleActionMenu = (
    event: MouseEvent<HTMLButtonElement>,
    row: StudentSummaryItem
  ) => {
    if (openMenu?.row.userId === row.userId) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 192;
    const menuHeight = 148;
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
    const studentName = toTitleCase(row.fullName);
    setIsConfirmingAction(true);
    try {
      if (type === 'archive') {
        await studentApi.archive(row.userId);
      } else {
        await studentApi.temporaryDelete(row.userId);
      }
      setConfirmAction(null);
      await fetchStudents();
      setFeedback({
        variant: 'success',
        title: type === 'archive' ? 'Account Archived' : 'Account Deleted',
        message:
          type === 'archive'
            ? `${studentName} has been archived.`
            : `${studentName} has been moved to temporary delete.`,
      });
    } catch (error) {
      setConfirmAction(null);
      setFeedback({
        variant: 'error',
        title: type === 'archive' ? 'Archive Failed' : 'Delete Failed',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to update student account.',
      });
    } finally {
      setIsConfirmingAction(false);
    }
  };

  const showFrom = totalElements === 0 ? 0 : currentPage * PAGE_SIZE + 1;
  const showTo = Math.min((currentPage + 1) * PAGE_SIZE, totalElements);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Student accounts
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Review student accounts, sign-in methods, activity, and platform access.
        </p>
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
              placeholder="Search name or email..."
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

          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="student-login-method" className="font-medium text-slate-500">
              Sign-in:
            </label>
            <select
              id="student-login-method"
              value={loginMethod}
              onChange={(event) => {
                setLoginMethod(event.target.value as LoginMethodFilter);
                setCurrentPage(0);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              <option value="ALL">All Methods</option>
              <option value="MANUAL">Manual Login</option>
              <option value="GOOGLE">Continue with Google</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Login Method</th>
                <th className="px-5 py-3">Registration Date</th>
                <th className="px-5 py-3">Last Active</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ height: `${PAGE_SIZE * 56}px` }}
                    className="px-5 text-center align-middle text-slate-500"
                  >
                    <span className="inline-flex items-center gap-2">
                      <LoaderCircle size={16} className="animate-spin text-primary" />
                      Loading student accounts...
                    </span>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ height: `${PAGE_SIZE * 56}px` }}
                    className="px-5 text-center align-middle text-slate-400"
                  >
                    No matching student accounts found.
                  </td>
                </tr>
              ) : (
                <>
                  {students.map((row) => {
                    const badge = statusBadgeProps(row.accountStatus);
                    const displayName = toTitleCase(row.fullName);
                    return (
                      <tr
                        key={row.userId}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5 align-middle">
                          <div className="flex items-center gap-3">
                            {row.photoUrl && !failedPhotoIds[row.userId] ? (
                              <img
                                src={row.photoUrl}
                                alt={displayName}
                                onError={() =>
                                  setFailedPhotoIds((prev) => ({
                                    ...prev,
                                    [row.userId]: true,
                                  }))
                                }
                                className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-700">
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
                            {row.loginMethod === 'GOOGLE'
                              ? 'Continue with Google'
                              : 'Manual Login'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 align-middle whitespace-nowrap text-slate-600">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="px-5 py-3.5 align-middle whitespace-nowrap text-slate-600">
                          {formatLastActive(row.lastLoginAt)}
                        </td>
                        <td className="px-5 py-3.5 align-middle">
                          <StatusBadge label={badge.label} tone={badge.tone} />
                        </td>
                        <td className="px-5 py-3.5 align-middle text-right">
                          <button
                            type="button"
                            data-student-menu-trigger="true"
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
                  {Array.from(
                    { length: Math.max(0, PAGE_SIZE - students.length) },
                    (_, index) => (
                      <tr
                        key={`empty-slot-${index}`}
                        aria-hidden="true"
                        className="h-14"
                      >
                        <td colSpan={6} className="p-0" />
                      </tr>
                    )
                  )}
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
                const id = openMenu.row.userId;
                setOpenMenu(null);
                navigate(`/admin/users/${id}`);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Eye size={15} className="text-slate-500" />
              View Details
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenu.row;
                setOpenMenu(null);
                setConfirmAction({ type: 'archive', row: target });
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Archive size={15} className="text-amber-600" />
              Archive Account
            </button>
            <div className="my-1 border-t border-slate-100" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = openMenu.row;
                setOpenMenu(null);
                setConfirmAction({ type: 'delete', row: target });
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={15} className="text-red-500" />
              Delete Account
            </button>
          </div>,
          document.body
        )}

      <ConfirmModal
        open={Boolean(confirmAction)}
        variant={confirmAction?.type === 'delete' ? 'danger' : 'warning'}
        title={
          confirmAction?.type === 'delete'
            ? 'Delete Student Account?'
            : 'Archive Student Account?'
        }
        message={
          confirmAction
            ? confirmAction.type === 'delete'
              ? `Are you sure you want to delete ${toTitleCase(confirmAction.row.fullName)}? It will be moved to temporary delete.`
              : `Are you sure you want to archive ${toTitleCase(confirmAction.row.fullName)}? You can restore it later.`
            : ''
        }
        confirmLabel={
          confirmAction?.type === 'delete' ? 'Delete' : 'Archive'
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

export default UserAccountsPage;
