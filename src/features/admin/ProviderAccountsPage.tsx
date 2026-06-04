import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Archive,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  LoaderCircle,
  MoreVertical,
  PlusCircle,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmModal from '../../components/ui/ConfirmModal';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import { API_BASE_URL } from '../../config/constants';
import { ApiClientError } from '../../config/api/client';
import { authApi } from '../../config/api/auth.api';
import { providerApi } from '../../config/api/provider.api';
import {
  FormField as ProviderFieldShell,
  formControlClass,
  formControlErrorClass,
} from './components/FormField';
import ProviderAddressFields from './components/ProviderAddressFields';
import ProviderDocumentsStep from './components/ProviderDocumentsStep';
import ProviderLogoUpload from './components/ProviderLogoUpload';
import {
  EMPTY_PROVIDER_FORM,
  ORGANIZATION_TYPES,
  PROVIDER_FIELD_LIMITS,
  type CreatedProvider,
  type ProviderDocumentRow,
  type ProviderFieldErrors,
  type ProviderForm,
  type ProviderFormField,
  type ProviderSummaryItem,
} from './providers/provider.types';
import {
  toProviderCreatePayload,
  validateProviderField,
  validateProviderStepOne,
  validateProviderStepTwo,
} from './providers/providerValidation';

type FormStep = 1 | 2 | 3;
type StatusTab = 'all' | 'active' | 'disabled';
type EmailCheckStatus = 'idle' | 'checking' | 'available' | 'taken' | 'unavailable';

const PAGE_SIZE = 6;
const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'disabled', label: 'Disabled' },
];

const EMAIL_FIELD_NAMES: Record<string, ProviderFormField> = {
  email: 'email',
  accountEmail: 'email',
  registrationNo: 'registrationNo',
  registrationNumber: 'registrationNo',
  organizationName: 'organizationName',
  representativeName: 'representativeName',
  tin: 'tin',
  contactPhone: 'contactPhone',
};

const toTitleCase = (value: string) =>
  value
    .trim()
    .replace(/\S+/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());

const formatOrganizationType = (type: string) =>
  toTitleCase(
    ORGANIZATION_TYPES.find((item) => item.value === type)?.label ??
    type.replace(/_/g, ' ')
  );

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || 'PR';

const formatDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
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

interface ProviderTextFieldProps {
  field: Exclude<ProviderFormField, 'organizationType'>;
  label: string;
  form: ProviderForm;
  errors: ProviderFieldErrors;
  required?: boolean;
  type?: 'text' | 'email' | 'tel' | 'url';
  inputMode?: 'numeric' | 'tel' | 'url' | 'email';
  helperText?: string;
  warningText?: string;
  disabled: boolean;
  onChange: (field: ProviderFormField, value: string) => void;
  onBlur: (field: ProviderFormField) => void;
  sanitizeDigits?: boolean;
}

const ProviderTextField = ({
  field,
  label,
  form,
  errors,
  required = false,
  type = 'text',
  inputMode,
  helperText,
  warningText,
  disabled,
  onChange,
  onBlur,
  sanitizeDigits = false,
}: ProviderTextFieldProps) => {
  const value = form[field];
  const maxLength = PROVIDER_FIELD_LIMITS[field];

  return (
    <ProviderFieldShell
      id={field}
      label={label}
      required={required}
      maxLength={maxLength}
      value={value}
      helperText={helperText}
      warningText={warningText}
      error={errors[field]}
    >
      {({ id, ...ariaProps }) => (
        <input
          id={id}
          {...ariaProps}
          type={type}
          inputMode={sanitizeDigits ? 'numeric' : inputMode}
          pattern={sanitizeDigits ? '[0-9]*' : undefined}
          maxLength={maxLength}
          value={value}
          required={required}
          disabled={disabled}
          onBlur={() => onBlur(field)}
          onChange={(event) =>
            onChange(
              field,
              sanitizeDigits
                ? event.target.value.replace(/\D/g, '')
                : event.target.value
            )
          }
          className={`${formControlClass} mt-1.5 ${errors[field] ? formControlErrorClass : ''
            }`}
        />
      )}
    </ProviderFieldShell>
  );
};

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

/** Admin page for listing, creating, locking, archiving, and deleting provider accounts. */
const ProviderAccountsPage = () => {
  const navigate = useNavigate();
  const [providers, setProviders] = useState<ProviderSummaryItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [isLoadingTable, setIsLoadingTable] = useState(false);
  const [tableError, setTableError] = useState('');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [form, setForm] = useState<ProviderForm>({ ...EMPTY_PROVIDER_FORM });
  const [failedLogoIds, setFailedLogoIds] = useState<Record<number, boolean>>({});
  const [formStep, setFormStep] = useState<FormStep>(1);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoError, setLogoError] = useState('');
  const [documents, setDocuments] = useState<ProviderDocumentRow[]>([]);
  const [clientErrors, setClientErrors] = useState<ProviderFieldErrors>({});
  const [serverErrors, setServerErrors] = useState<ProviderFieldErrors>({});
  const [serverBanner, setServerBanner] = useState('');
  const [emailCheckStatus, setEmailCheckStatus] =
    useState<EmailCheckStatus>('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdProvider, setCreatedProvider] = useState<CreatedProvider | null>(
    null
  );
  const [openMenu, setOpenMenu] = useState<{
    row: ProviderSummaryItem;
    top: number;
    left: number;
    openUp: boolean;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'archive' | 'delete';
    row: ProviderSummaryItem;
  } | null>(null);
  const [isConfirmingAction, setIsConfirmingAction] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: FeedbackVariant;
    title: string;
    message: string;
  } | null>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const formBodyRef = useRef<HTMLDivElement>(null);
  const pendingFieldFocusRef = useRef<ProviderFormField | null>(null);
  const submissionLockRef = useRef(false);

  const errors = {
    ...clientErrors,
    ...serverErrors,
    ...(emailCheckStatus === 'taken'
      ? { email: 'This email is already in use.' }
      : {}),
  };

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
      if (target?.closest('[data-provider-menu-trigger="true"]')) return;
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

  const toggleActionMenu = (
    event: MouseEvent<HTMLButtonElement>,
    row: ProviderSummaryItem
  ) => {
    if (openMenu?.row.userId === row.userId) {
      setOpenMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const menuWidth = 192;
    const menuHeight = 190;
    const openUp =
      window.innerHeight - rect.bottom < menuHeight && rect.top > menuHeight;
    const left = Math.max(
      12,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12)
    );
    const top = openUp ? rect.top - 6 : rect.bottom + 6;

    setOpenMenu({ row, top, left, openUp });
  };

  useEffect(() => {
    const email = form.email.trim().toLowerCase();
    if (!isCreateOpen || formStep !== 2 || !EMAIL_PATTERN.test(email)) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const response = await authApi.checkEmail(email);
        if (!response.data) {
          throw new Error('The server returned an invalid email check response.');
        }
        if (!cancelled) {
          setEmailCheckStatus(
            response.data.available ? 'available' : 'taken'
          );
        }
      } catch {
        if (!cancelled) setEmailCheckStatus('unavailable');
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [form.email, formStep, isCreateOpen]);

  const fetchProviders = useCallback(async () => {
    setIsLoadingTable(true);
    setTableError('');
    try {
      const response = await providerApi.getTable({
        page: currentPage,
        size: PAGE_SIZE,
        search: debouncedSearch,
        status: statusTab,
      });
      const pageData = response.data;
      if (pageData) {
        setProviders(pageData.content);
        setTotalElements(pageData.totalElements);
        setTotalPages(Math.max(1, pageData.totalPages));
      }
    } catch (error) {
      setTableError(getErrorMessage(error));
    } finally {
      setIsLoadingTable(false);
    }
  }, [currentPage, debouncedSearch, statusTab]);

  useEffect(() => {
    void fetchProviders();
  }, [fetchProviders]);

  useEffect(() => {
    if (!isCreateOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCreateDialog();
        return;
      }

      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true');

      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleDialogKeys);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleDialogKeys);
      previouslyFocused?.focus();
    };
  }, [isCreateOpen]);

  function updateFormField<K extends keyof ProviderForm>(
    field: K,
    value: ProviderForm[K]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === 'email') {
      setEmailCheckStatus(
        isCreateOpen &&
          formStep === 2 &&
          EMAIL_PATTERN.test(String(value).trim())
          ? 'checking'
          : 'idle'
      );
    }
    setClientErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setServerErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setServerBanner('');
  }

  const handleFieldBlur = (field: ProviderFormField) => {
    const message = validateProviderField(form, field);
    setClientErrors((current) => {
      const next = { ...current };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  };

  function closeCreateDialog() {
    setIsCreateOpen(false);
    setForm({ ...EMPTY_PROVIDER_FORM });
    setFormStep(1);
    setLogoFile(null);
    setLogoError('');
    setDocuments([]);
    setClientErrors({});
    setServerErrors({});
    setServerBanner('');
    setEmailCheckStatus('idle');
    setCreatedProvider(null);
  }

  const openCreateDialog = () => {
    setForm({ ...EMPTY_PROVIDER_FORM });
    setFormStep(1);
    setLogoFile(null);
    setLogoError('');
    setDocuments([]);
    setClientErrors({});
    setServerErrors({});
    setServerBanner('');
    setEmailCheckStatus('idle');
    setCreatedProvider(null);
    setIsCreateOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;

    const { type, row } = confirmAction;
    const orgName = toTitleCase(row.organizationName);
    setIsConfirmingAction(true);
    try {
      if (type === 'archive') {
        await providerApi.archive(row.userId);
      } else {
        await providerApi.temporaryDelete(row.userId);
      }
      setConfirmAction(null);
      await fetchProviders();
      setFeedback({
        variant: 'success',
        title: type === 'archive' ? 'Account Archived' : 'Account Deleted',
        message:
          type === 'archive'
            ? `${orgName} has been archived.`
            : `${orgName} has been moved to temporary delete.`,
      });
    } catch (error) {
      setConfirmAction(null);
      setFeedback({
        variant: 'error',
        title: type === 'archive' ? 'Archive Failed' : 'Delete Failed',
        message: getErrorMessage(error),
      });
    } finally {
      setIsConfirmingAction(false);
    }
  };

  const focusFirstError = (fieldErrors: ProviderFieldErrors) => {
    const firstField = Object.keys(fieldErrors)[0] as
      | ProviderFormField
      | undefined;
    if (!firstField) return;

    const targetStep: FormStep =
      firstField === 'email' ||
        firstField === 'representativeName' ||
        firstField === 'designation' ||
        firstField === 'contactPhone' ||
        firstField === 'street' ||
        firstField === 'barangay' ||
        firstField === 'city' ||
        firstField === 'province' ||
        firstField === 'zipCode' ||
        firstField === 'psgcCode'
        ? 2
        : 1;

    pendingFieldFocusRef.current = firstField;
    if (targetStep !== formStep) {
      setFormStep(targetStep);
      return;
    }

    pendingFieldFocusRef.current = null;
    requestAnimationFrame(() => {
      const field = document.getElementById(firstField);
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
    });
  };

  useLayoutEffect(() => {
    if (!isCreateOpen) return;

    const pendingField = pendingFieldFocusRef.current;
    if (!pendingField) {
      if (formBodyRef.current) formBodyRef.current.scrollTop = 0;
      return;
    }

    pendingFieldFocusRef.current = null;
    requestAnimationFrame(() => {
      const field = document.getElementById(pendingField);
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
    });
  }, [formStep, isCreateOpen]);

  const handleStepSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerBanner('');

    if (formStep === 1) {
      const nextErrors = validateProviderStepOne(form);
      setClientErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        focusFirstError(nextErrors);
        return;
      }
      if (logoError) {
        document.getElementById('organizationLogo')?.focus();
        return;
      }
      setFormStep(2);
      return;
    }

    if (formStep === 2) {
      const nextErrors = validateProviderStepTwo(form);
      if (
        Object.keys(nextErrors).length === 0 &&
        emailCheckStatus === 'checking'
      ) {
        document.getElementById('email')?.focus();
        return;
      }
      if (emailCheckStatus === 'taken') {
        nextErrors.email = 'This email is already in use.';
      }
      setClientErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        focusFirstError(nextErrors);
        return;
      }
      setFormStep(3);
      return;
    }

    void submitProvider();
  };

  const applyApiFieldErrors = (error: ApiClientError) => {
    const mapped: ProviderFieldErrors = {};
    for (const [field, message] of Object.entries(error.fieldErrors)) {
      const target = EMAIL_FIELD_NAMES[field];
      if (target) mapped[target] = message;
    }

    if (error.status === 409 && Object.keys(mapped).length === 0) {
      const message = error.message.toLowerCase();
      if (message.includes('email')) mapped.email = error.message;
      else if (message.includes('registration')) {
        mapped.registrationNo = error.message;
      }
    }

    if (Object.keys(mapped).length > 0) {
      setServerErrors(mapped);
      focusFirstError(mapped);
      setServerBanner('');
    } else {
      setServerBanner(error.message);
    }
  };

  async function submitProvider(skipDocuments = false) {
    if (submissionLockRef.current) return;
    setServerBanner('');
    const payload = toProviderCreatePayload(form);
    if (!payload) {
      setServerBanner('Select an organization type before creating the account.');
      setFormStep(1);
      return;
    }

    const incompleteDocument = !skipDocuments
      ? documents.find(
        (document) =>
          (document.docType || document.file) &&
          (!document.docType || !document.file)
      )
      : undefined;
    if (incompleteDocument) {
      setServerBanner(
        'Complete or remove each document row, or skip documents and add them later.'
      );
      return;
    }

    submissionLockRef.current = true;
    setIsSubmitting(true);
    try {
      let providerId = createdProvider?.id ?? createdProvider?.userId;
      if (!createdProvider) {
        const response = await providerApi.create(payload);
        providerId = response.data?.userId ?? response.data?.id;
        const created = {
          ...(providerId ? { id: providerId } : {}),
          ...(response.data?.userId ? { userId: response.data.userId } : {}),
        };
        setCreatedProvider(created);

        if (providerId && logoFile) {
          await providerApi.uploadLogo(providerId, logoFile);
        }
      }

      if (skipDocuments || documents.length === 0) {
        closeCreateDialog();
        await fetchProviders();
        return;
      }

      if (!providerId) {
        setServerBanner(
          'The provider was created, but the server did not return an ID needed to upload documents. You can skip documents and add them later.'
        );
        return;
      }

      const pendingDocuments = documents.filter(
        (document) =>
          document.file &&
          document.docType &&
          document.status !== 'uploaded'
      );
      let failedUploads = 0;
      for (const document of pendingDocuments) {
        try {
          await providerApi.uploadDocument(providerId, document);
          setDocuments((current) =>
            current.map((item) =>
              item.id === document.id
                ? { ...item, status: 'uploaded', error: undefined }
                : item
            )
          );
        } catch (error) {
          failedUploads += 1;
          const message = getErrorMessage(error);
          setDocuments((current) =>
            current.map((item) =>
              item.id === document.id
                ? { ...item, status: 'failed', error: message }
                : item
            )
          );
        }
      }

      if (failedUploads > 0) {
        setServerBanner(
          `The provider account was created, but ${failedUploads} document upload${failedUploads === 1 ? '' : 's'} failed. Review the file status and retry.`
        );
        await fetchProviders();
        return;
      }

      closeCreateDialog();
      await fetchProviders();
    } catch (error) {
      if (error instanceof ApiClientError) {
        applyApiFieldErrors(error);
      } else {
        setServerBanner(getErrorMessage(error));
      }
    } finally {
      submissionLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  const showFrom = totalElements === 0 ? 0 : currentPage * PAGE_SIZE + 1;
  const showTo = Math.min((currentPage + 1) * PAGE_SIZE, totalElements);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Provider accounts
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Create, review, and control scholarship organization access.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateDialog}
          disabled={isSubmitting}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover"
        >
          <PlusCircle size={16} aria-hidden="true" />
          Create new provider
        </button>
      </div>

      {tableError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{tableError}</p>
          <button
            type="button"
            onClick={() => setTableError('')}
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
              placeholder="Search organization, rep, or email..."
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

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {STATUS_TABS.map((tab) => {
                const active = statusTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setStatusTab(tab.key);
                      setCurrentPage(0);
                    }}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${active
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-medium text-slate-400">
              {totalElements} total
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Organization</th>
                <th className="px-5 py-3">Representative</th>
                <th className="px-5 py-3">Programs</th>
                <th className="px-5 py-3">Date Created</th>
                <th className="px-5 py-3">Account Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {isLoadingTable || providers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    style={{ height: `${PAGE_SIZE * 64}px` }}
                    className="px-5 text-center align-middle text-slate-500"
                  >
                    {isLoadingTable ? (
                      <span className="inline-flex items-center gap-2">
                        <LoaderCircle
                          size={16}
                          className="animate-spin text-primary"
                        />
                        Loading providers...
                      </span>
                    ) : (
                      'No matching provider accounts found.'
                    )}
                  </td>
                </tr>
              ) : (
                <>
                  {providers.map((row) => {
                    const badge = statusBadgeProps(row.accountStatus);
                    return (
                      <tr
                        key={row.userId}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            {row.logoUrl && !failedLogoIds[row.userId] ? (
                              <img
                                src={`${API_ORIGIN}${row.logoUrl}`}
                                alt={row.organizationName}
                                onError={() =>
                                  setFailedLogoIds((prev) => ({
                                    ...prev,
                                    [row.userId]: true,
                                  }))
                                }
                                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-xs font-bold text-primary">
                                {getInitials(row.organizationName)}
                              </div>
                            )}
                            <div className="min-w-0 max-w-[220px]">
                              <p
                                title={toTitleCase(row.organizationName)}
                                className="truncate font-semibold text-slate-900"
                              >
                                {toTitleCase(row.organizationName)}
                              </p>
                              <p
                                title={formatOrganizationType(row.organizationType)}
                                className="truncate text-xs text-slate-500"
                              >
                                {formatOrganizationType(row.organizationType)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="max-w-[220px]">
                            <p
                              title={toTitleCase(row.representativeName)}
                              className="truncate font-semibold text-slate-800"
                            >
                              {toTitleCase(row.representativeName)}
                            </p>
                            <p
                              title={row.email}
                              className="truncate text-xs text-slate-500"
                            >
                              {row.email}
                            </p>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="font-bold text-primary">
                            {row.programsCount}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge label={badge.label} tone={badge.tone} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            data-provider-menu-trigger="true"
                            aria-label={`Actions for ${row.organizationName}`}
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
                    { length: Math.max(0, PAGE_SIZE - providers.length) },
                    (_, index) => (
                      <tr
                        key={`empty-provider-row-${index}`}
                        aria-hidden="true"
                        className="h-16"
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
              disabled={currentPage === 0 || isLoadingTable}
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
              disabled={currentPage + 1 >= totalPages || isLoadingTable}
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

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-provider-title"
            tabIndex={-1}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <header className="shrink-0 border-b border-slate-200">
              <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Building2 size={19} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                      Provider onboarding
                    </p>
                    <h2
                      id="create-provider-title"
                      className="mt-1 text-lg font-bold tracking-tight text-slate-900"
                    >
                      Create provider account
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Complete organization and primary contact details.
                      Required fields are marked with *.
                    </p>
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeCreateDialog}
                  aria-label="Close dialog"
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <ol
                className="flex items-center gap-2 px-5 pb-3 sm:gap-3 sm:px-6"
                aria-label="Provider creation steps"
              >
                {[
                  { step: 1 as const, label: 'Organization' },
                  { step: 2 as const, label: 'Contact & address' },
                  { step: 3 as const, label: 'Documents' },
                ].map(({ step, label }, index) => {
                  const completed = formStep > step;
                  const active = formStep === step;
                  return (
                    <li
                      key={step}
                      className="flex min-w-0 flex-1 items-center gap-2 last:flex-none"
                      aria-current={active ? 'step' : undefined}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${active || completed
                            ? 'bg-primary text-white'
                            : 'bg-slate-100 text-slate-500'
                          }`}
                      >
                        {completed ? (
                          <Check size={15} aria-label="Completed" />
                        ) : (
                          step
                        )}
                      </span>
                      <span
                        className={`truncate text-xs font-semibold ${active
                            ? 'text-primary'
                            : completed
                              ? 'text-slate-600'
                              : 'text-slate-400'
                          }`}
                      >
                        {label}
                      </span>
                      {index < 2 && (
                        <span
                          className={`h-px min-w-3 flex-1 ${completed ? 'bg-primary' : 'bg-slate-200'
                            }`}
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })}
              </ol>
            </header>

            {serverBanner && (
              <div
                role="alert"
                className="mx-4 mt-4 flex shrink-0 items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 sm:mx-6"
              >
                <p>{serverBanner}</p>
                <button
                  type="button"
                  onClick={() => setServerBanner('')}
                  aria-label="Dismiss error"
                  className="shrink-0 rounded p-0.5 hover:bg-red-100"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <form
              noValidate
              onSubmit={handleStepSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div
                ref={formBodyRef}
                className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"
              >
                {formStep === 1 && (
                  <div className="space-y-5">
                    <ProviderLogoUpload
                      file={logoFile}
                      error={logoError}
                      disabled={isSubmitting}
                      onChange={(file) => {
                        setLogoFile(file);
                        setLogoError('');
                      }}
                      onError={setLogoError}
                    />

                    <section className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        About the organization
                      </h3>
                      <ProviderFieldShell
                        id="description"
                        label="Description"
                        maxLength={PROVIDER_FIELD_LIMITS.description}
                        value={form.description}
                      >
                        {({ id, ...ariaProps }) => (
                          <textarea
                            id={id}
                            {...ariaProps}
                            rows={3}
                            maxLength={PROVIDER_FIELD_LIMITS.description}
                            value={form.description}
                            disabled={isSubmitting}
                            onChange={(event) =>
                              updateFormField('description', event.target.value)
                            }
                            className={`mt-1.5 min-h-24 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50`}
                          />
                        )}
                      </ProviderFieldShell>
                    </section>

                    <section className="space-y-4 border-t border-slate-200 pt-5">
                      <h3 className="text-sm font-bold text-slate-900">
                        Organization details
                      </h3>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <ProviderTextField
                          field="organizationName"
                          label="Organization name"
                          form={form}
                          errors={errors}
                          required
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                        <ProviderFieldShell
                          id="organizationType"
                          label="Organization type"
                          required
                          error={errors.organizationType}
                        >
                          {({ id, ...ariaProps }) => (
                            <select
                              id={id}
                              {...ariaProps}
                              value={form.organizationType}
                              required
                              disabled={isSubmitting}
                              onBlur={() => handleFieldBlur('organizationType')}
                              onChange={(event) => {
                                const selected = ORGANIZATION_TYPES.find(
                                  (item) => item.value === event.target.value
                                )?.value ?? '';
                                updateFormField('organizationType', selected);
                              }}
                              className={`${formControlClass} mt-1.5 ${errors.organizationType
                                  ? formControlErrorClass
                                  : ''
                                }`}
                            >
                              <option value="">Select type</option>
                              {ORGANIZATION_TYPES.map((item) => (
                                <option key={item.value} value={item.value}>
                                  {item.label}
                                </option>
                              ))}
                            </select>
                          )}
                        </ProviderFieldShell>
                        <ProviderTextField
                          field="parentAgency"
                          label="Parent agency"
                          form={form}
                          errors={errors}
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                        <ProviderTextField
                          field="registrationNo"
                          label="Registration number"
                          form={form}
                          errors={errors}
                          helperText="Letters, numbers, dashes, slashes, periods, and spaces are allowed."
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                        <ProviderTextField
                          field="tin"
                          label="Tax Identification Number (TIN)"
                          form={form}
                          errors={errors}
                          helperText="Enter 9 or 12 digits; dashes are allowed."
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                        <ProviderTextField
                          field="website"
                          label="Website"
                          type="url"
                          inputMode="url"
                          helperText="Include http:// or https://."
                          form={form}
                          errors={errors}
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                      </div>
                    </section>
                  </div>
                )}

                {formStep === 2 && (
                  <div className="space-y-5">
                    <section className="space-y-4">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Primary contact
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Contact information for the provider account.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <ProviderTextField
                          field="representativeName"
                          label="Representative name"
                          form={form}
                          errors={errors}
                          required
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                        <ProviderTextField
                          field="designation"
                          label="Designation"
                          form={form}
                          errors={errors}
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                        <ProviderFieldShell
                          id="contactPhone"
                          label="Contact phone"
                          maxLength={PROVIDER_FIELD_LIMITS.contactPhone}
                          value={form.contactPhone}
                          helperText="Enter 10 digits after +63 (e.g. 9171234567)."
                          error={errors.contactPhone}
                        >
                          {({ id, ...ariaProps }) => (
                            <div
                              className={`mt-1.5 flex items-stretch overflow-hidden rounded-lg border bg-white transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 ${errors.contactPhone
                                  ? 'border-red-400'
                                  : 'border-slate-300'
                                }`}
                            >
                              <span className="flex select-none items-center border-r border-slate-300 bg-slate-100 px-3 text-xs font-semibold text-slate-600">
                                +63
                              </span>
                              <input
                                id={id}
                                {...ariaProps}
                                type="tel"
                                inputMode="numeric"
                                maxLength={PROVIDER_FIELD_LIMITS.contactPhone}
                                placeholder="9171234567"
                                value={form.contactPhone}
                                disabled={isSubmitting}
                                onBlur={() => handleFieldBlur('contactPhone')}
                                onChange={(event) =>
                                  updateFormField(
                                    'contactPhone',
                                    event.target.value
                                      .replace(/\D/g, '')
                                      .slice(0, PROVIDER_FIELD_LIMITS.contactPhone)
                                  )
                                }
                                className="h-11 w-full border-0 bg-transparent px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:bg-slate-50"
                              />
                            </div>
                          )}
                        </ProviderFieldShell>
                        <ProviderTextField
                          field="email"
                          label="Account email"
                          type="email"
                          inputMode="email"
                          helperText={
                            emailCheckStatus === 'checking'
                              ? 'Checking email availability…'
                              : emailCheckStatus === 'available'
                                ? 'Email is available. A temporary password will be sent to this email.'
                                : emailCheckStatus === 'unavailable'
                                  ? 'Could not check availability right now. You can continue; the server will verify it when submitted.'
                                  : 'A temporary password will be generated and sent to this email.'
                          }
                          form={form}
                          errors={errors}
                          required
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                      </div>
                    </section>

                    <section className="space-y-4 border-t border-slate-200 pt-5">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Organization address
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Select an area, city or municipality, and barangay.
                          Barangay options load after a city is selected.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <ProviderTextField
                          field="street"
                          label="Street"
                          form={form}
                          errors={errors}
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                        />
                        <ProviderTextField
                          field="zipCode"
                          label="ZIP code"
                          form={form}
                          errors={errors}
                          helperText="4 digits."
                          disabled={isSubmitting}
                          onChange={updateFormField}
                          onBlur={handleFieldBlur}
                          sanitizeDigits
                        />
                        <ProviderAddressFields
                          province={form.province}
                          city={form.city}
                          barangay={form.barangay}
                          psgcCode={form.psgcCode}
                          errors={{
                            province: errors.province,
                            city: errors.city,
                            barangay: errors.barangay,
                            psgcCode: errors.psgcCode,
                          }}
                          onChange={(field, value) =>
                            updateFormField(field, value)
                          }
                          onBlur={handleFieldBlur}
                        />
                      </div>
                    </section>
                  </div>
                )}

                {formStep === 3 && (
                  <ProviderDocumentsStep
                    organizationType={
                      form.organizationType || 'PRIVATE_FOUNDATION'
                    }
                    documents={documents}
                    disabled={isSubmitting}
                    onChange={setDocuments}
                  />
                )}
              </div>

              <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
                {formStep > 1 && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      const nextStep = formStep === 3 ? 2 : 1;
                      if (
                        nextStep === 2 &&
                        EMAIL_PATTERN.test(form.email.trim())
                      ) {
                        setEmailCheckStatus('checking');
                      }
                      setFormStep(nextStep);
                    }}
                    className="h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    Back
                  </button>
                )}
                {formStep === 3 && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void submitProvider(true)}
                    className="h-11 rounded-lg px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
                  >
                    Skip documents
                  </button>
                )}
                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    (formStep === 2 && emailCheckStatus === 'checking')
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  {formStep === 1
                    ? 'Continue'
                    : formStep === 2
                      ? 'Continue to documents'
                      : createdProvider
                        ? 'Retry failed uploads'
                        : 'Create provider account'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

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
                navigate(`/admin/providers/${id}`);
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
            ? 'Delete Provider Account?'
            : 'Archive Provider Account?'
        }
        message={
          confirmAction
            ? confirmAction.type === 'delete'
              ? `Are you sure you want to delete ${toTitleCase(confirmAction.row.organizationName)}? It will be moved to temporary delete.`
              : `Are you sure you want to archive ${toTitleCase(confirmAction.row.organizationName)}? You can restore it later.`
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

export default ProviderAccountsPage;
