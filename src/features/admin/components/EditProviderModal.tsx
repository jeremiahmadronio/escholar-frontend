import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Check, FileText, LoaderCircle, Trash2, X } from 'lucide-react';
import { API_BASE_URL } from '../../../config/constants';
import { ApiClientError } from '../../../config/api/client';
import {
  FormField,
  formControlClass,
  formControlErrorClass,
} from './FormField';
import ProviderAddressFields from './ProviderAddressFields';
import ProviderDocumentsStep from './ProviderDocumentsStep';
import ProviderLogoUpload from './ProviderLogoUpload';
import {
  DOCUMENT_TYPES,
  ORGANIZATION_TYPES,
  type ProviderCreatePayload,
  type ProviderDetail,
  type ProviderDocumentRow,
  type ProviderFieldErrors,
  type ProviderForm,
  type ProviderFormField,
  PROVIDER_FIELD_LIMITS,
} from '../providers/provider.types';
import {
  getEmptyProviderForm,
  toProviderCreatePayload,
  validateProviderField,
  validateProviderStepOne,
  validateProviderStepTwo,
} from '../providers/providerValidation';

interface EditProviderModalProps {
  provider: ProviderDetail;
  onClose: () => void;
  onSave: (
    payload: ProviderCreatePayload,
    logoFile: File | null,
    newDocuments: ProviderDocumentRow[],
    removedDocumentIds: number[]
  ) => Promise<void>;
}

type EditStep = 1 | 2 | 3;
type EditableTextField = Exclude<ProviderFormField, 'organizationType'>;

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const createInitialForm = (provider: ProviderDetail): ProviderForm => ({
  ...getEmptyProviderForm(),
  email: provider.email,
  organizationName: provider.organizationName,
  organizationType: provider.organizationType,
  parentAgency: provider.parentAgency ?? '',
  registrationNo: provider.registrationNo ?? '',
  tin: provider.tin ?? '',
  street: provider.street ?? '',
  barangay: provider.barangay ?? '',
  city: provider.city ?? '',
  province: provider.province ?? '',
  zipCode: provider.zipCode ?? '',
  psgcCode: provider.psgcCode ?? '',
  website: provider.website ?? '',
  description: provider.description ?? '',
  representativeName: provider.representativeName,
  designation: provider.designation ?? '',
  contactPhone:
    provider.contactPhone
      ?.replace(/^\+?63/, '')
      .replace(/\D/g, '')
      .slice(-10) ?? '',
});

const isProviderField = (field: string): field is ProviderFormField =>
  Object.prototype.hasOwnProperty.call(getEmptyProviderForm(), field);

/** Modal form for editing an existing scholarship provider's organization details. */
const EditProviderModal = ({
  provider,
  onClose,
  onSave,
}: EditProviderModalProps) => {
  const [form, setForm] = useState(() => createInitialForm(provider));
  const [formStep, setFormStep] = useState<EditStep>(1);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoError, setLogoError] = useState('');
  const [newDocuments, setNewDocuments] = useState<ProviderDocumentRow[]>([]);
  const [removedDocumentIds, setRemovedDocumentIds] = useState<number[]>([]);
  const [errors, setErrors] = useState<ProviderFieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const formBodyRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const isSubmittingRef = useRef(isSubmitting);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmittingRef.current) {
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (!focusable.length) return;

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

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, []);

  const updateField = (field: ProviderFormField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setServerError('');
  };

  const handleBlur = (field: ProviderFormField) => {
    const error = validateProviderField(form, field);
    setErrors((current) => {
      if (!error && !current[field]) return current;
      const next = { ...current };
      if (error) next[field] = error;
      else delete next[field];
      return next;
    });
  };

  const focusFirstError = (fieldErrors: ProviderFieldErrors) => {
    const firstInvalidField = Object.keys(fieldErrors)[0];
    if (!firstInvalidField) return;
    requestAnimationFrame(() => {
      const field = document.getElementById(firstInvalidField);
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.focus({ preventScroll: true });
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError('');

    if (formStep === 1) {
      const stepOneErrors = validateProviderStepOne(form);
      setErrors(stepOneErrors);
      if (Object.keys(stepOneErrors).length > 0) {
        focusFirstError(stepOneErrors);
        return;
      }
      if (logoError) {
        document.getElementById('organizationLogo')?.focus();
        return;
      }
      setFormStep(2);
      formBodyRef.current?.scrollTo({ top: 0 });
      return;
    }

    if (formStep === 2) {
      const stepTwoErrors = validateProviderStepTwo(form);
      setErrors(stepTwoErrors);
      if (Object.keys(stepTwoErrors).length > 0) {
        focusFirstError(stepTwoErrors);
        return;
      }
      setFormStep(3);
      formBodyRef.current?.scrollTo({ top: 0 });
      return;
    }

    const incompleteDocument = newDocuments.find(
      (document) =>
        (document.docType || document.file) &&
        (!document.docType || !document.file)
    );
    if (incompleteDocument) {
      setServerError(
        'Complete or remove each new document row before saving.'
      );
      return;
    }

    const payload = toProviderCreatePayload(form);
    if (!payload) {
      setServerError('Select a valid organization type before saving.');
      setFormStep(1);
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    let saved = false;
    try {
      await onSave(payload, logoFile, newDocuments, removedDocumentIds);
      saved = true;
      onCloseRef.current();
    } catch (error) {
      if (error instanceof ApiClientError) {
        const fieldErrors = Object.fromEntries(
          Object.entries(error.fieldErrors).filter(([field]) =>
            isProviderField(field)
          )
        ) as ProviderFieldErrors;
        if (Object.keys(fieldErrors).length) {
          setErrors((current) => ({ ...current, ...fieldErrors }));
        }
        setServerError(error.message);
      } else {
        setServerError(
          error instanceof Error
            ? error.message
            : 'Unable to update provider details. Please try again.'
        );
      }
    } finally {
      isSubmittingRef.current = false;
      if (!saved) setIsSubmitting(false);
    }
  };

  const renderTextField = (
    field: EditableTextField,
    label: string,
    options: {
      required?: boolean;
      type?: 'text' | 'email' | 'tel' | 'url';
      helperText?: string;
      digitsOnly?: boolean;
    } = {}
  ) => {
    const value = form[field];
    const maxLength = PROVIDER_FIELD_LIMITS[field];

    return (
      <FormField
        key={field}
        id={field}
        label={label}
        required={options.required}
        maxLength={maxLength}
        value={value}
        helperText={options.helperText}
        error={errors[field]}
      >
        {({ id, ...ariaProps }) => (
          <input
            id={id}
            {...ariaProps}
            type={options.type ?? 'text'}
            inputMode={options.digitsOnly ? 'numeric' : undefined}
            pattern={options.digitsOnly ? '[0-9]*' : undefined}
            maxLength={maxLength}
            value={value}
            disabled={isSubmitting}
            onBlur={() => handleBlur(field)}
            onChange={(event) =>
              updateField(
                field,
                options.digitsOnly
                  ? event.target.value.replace(/\D/g, '')
                  : event.target.value
              )
            }
            className={`${formControlClass} mt-1.5 ${
              errors[field] ? formControlErrorClass : ''
            }`}
          />
        )}
      </FormField>
    );
  };

  const existingLogoUrl = provider.logoUrl
    ? `${API_ORIGIN}${provider.logoUrl}`
    : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-provider-title"
        tabIndex={-1}
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl outline-none"
      >
        <header className="shrink-0 border-b border-slate-200">
          <div className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Building2 size={19} aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                  Provider profile
                </p>
                <h2
                  id="edit-provider-title"
                  className="mt-1 text-lg font-bold tracking-tight text-slate-900"
                >
                  Edit provider account
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update organization, logo, and primary contact details.
                  Required fields are marked with *.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close edit form"
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <ol
            className="flex items-center gap-2 px-5 pb-3 sm:gap-3 sm:px-6"
            aria-label="Provider edit steps"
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
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      active || completed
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
                    className={`truncate text-xs font-semibold ${
                      active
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
                      className={`h-px min-w-3 flex-1 ${
                        completed ? 'bg-primary' : 'bg-slate-200'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </header>

        {serverError && (
          <div
            role="alert"
            className="mx-4 mt-4 flex shrink-0 items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 sm:mx-6"
          >
            <p>{serverError}</p>
            <button
              type="button"
              onClick={() => setServerError('')}
              aria-label="Dismiss error"
              className="shrink-0 rounded p-0.5 hover:bg-red-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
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
                  existingLogoUrl={existingLogoUrl}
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
                  <FormField
                    id="description"
                    label="Description"
                    maxLength={PROVIDER_FIELD_LIMITS.description}
                    value={form.description}
                    error={errors.description}
                  >
                    {({ id, ...ariaProps }) => (
                      <textarea
                        id={id}
                        {...ariaProps}
                        rows={3}
                        maxLength={PROVIDER_FIELD_LIMITS.description}
                        value={form.description}
                        disabled={isSubmitting}
                        onBlur={() => handleBlur('description')}
                        onChange={(event) =>
                          updateField('description', event.target.value)
                        }
                        className={`mt-1.5 min-h-24 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:bg-slate-50 ${
                          errors.description ? formControlErrorClass : ''
                        }`}
                      />
                    )}
                  </FormField>
                </section>

                <section className="space-y-4 border-t border-slate-200 pt-5">
                  <h3 className="text-sm font-bold text-slate-900">
                    Organization details
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {renderTextField('organizationName', 'Organization name', {
                      required: true,
                    })}
                    <FormField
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
                          disabled={isSubmitting}
                          onBlur={() => handleBlur('organizationType')}
                          onChange={(event) =>
                            updateField('organizationType', event.target.value)
                          }
                          className={`${formControlClass} mt-1.5 ${
                            errors.organizationType ? formControlErrorClass : ''
                          }`}
                        >
                          <option value="">Select type</option>
                          {ORGANIZATION_TYPES.map((type) => (
                            <option key={type.value} value={type.value}>
                              {type.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </FormField>
                    {renderTextField('parentAgency', 'Parent agency')}
                    {renderTextField('registrationNo', 'Registration number', {
                      helperText:
                        'Letters, numbers, dashes, slashes, periods, and spaces are allowed.',
                    })}
                    {renderTextField('tin', 'Tax Identification Number (TIN)', {
                      helperText: 'Enter 9 or 12 digits; dashes are allowed.',
                    })}
                    {renderTextField('website', 'Website', {
                      type: 'url',
                      helperText: 'Include http:// or https://.',
                    })}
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
                    {renderTextField(
                      'representativeName',
                      'Representative name',
                      { required: true }
                    )}
                    {renderTextField('designation', 'Designation')}
                    <FormField
                      id="contactPhone"
                      label="Contact phone"
                      maxLength={PROVIDER_FIELD_LIMITS.contactPhone}
                      value={form.contactPhone}
                      helperText="Enter 10 digits after +63 (e.g. 9171234567)."
                      error={errors.contactPhone}
                    >
                      {({ id, ...ariaProps }) => (
                        <div
                          className={`mt-1.5 flex items-stretch overflow-hidden rounded-lg border bg-white transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 ${
                            errors.contactPhone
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
                            onBlur={() => handleBlur('contactPhone')}
                            onChange={(event) =>
                              updateField(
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
                    </FormField>
                    {renderTextField('email', 'Account email', {
                      required: true,
                      type: 'email',
                    })}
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
                    {renderTextField('street', 'Street')}
                    {renderTextField('zipCode', 'ZIP code', {
                      digitsOnly: true,
                      helperText: '4 digits.',
                    })}
                    <ProviderAddressFields
                      province={form.province}
                      city={form.city}
                      barangay={form.barangay}
                      psgcCode={form.psgcCode}
                      errors={errors}
                      onChange={updateField}
                      onBlur={handleBlur}
                    />
                  </div>
                </section>
              </div>
            )}
            {formStep === 3 && (
              <div className="space-y-6">
                {provider.documents.length > 0 && (
                  <section className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Existing documents (
                      {
                        provider.documents.filter(
                          (doc) => !removedDocumentIds.includes(doc.id)
                        ).length
                      }
                      )
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {provider.documents.map((doc) => {
                        const isRemoved = removedDocumentIds.includes(doc.id);
                        const docLabel =
                          DOCUMENT_TYPES.find((t) => t.value === doc.docType)
                            ?.label ?? doc.docType;
                        return (
                          <div
                            key={doc.id}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                              isRemoved
                                ? 'border-red-200 bg-red-50/40 opacity-60'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <FileText
                                size={16}
                                className="shrink-0 text-primary"
                              />
                              <div className="min-w-0">
                                <p
                                  title={doc.originalFilename}
                                  className={`truncate text-xs font-semibold ${
                                    isRemoved
                                      ? 'text-slate-500 line-through'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  {doc.originalFilename}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {docLabel}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() =>
                                setRemovedDocumentIds((prev) =>
                                  isRemoved
                                    ? prev.filter((id) => id !== doc.id)
                                    : [...prev, doc.id]
                                )
                              }
                              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                isRemoved
                                  ? 'text-primary hover:bg-blue-50'
                                  : 'text-slate-500 hover:bg-red-50 hover:text-red-600'
                              }`}
                            >
                              {isRemoved ? (
                                'Undo'
                              ) : (
                                <Trash2 size={14} aria-label="Remove" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <ProviderDocumentsStep
                  organizationType={
                    form.organizationType || 'PRIVATE_FOUNDATION'
                  }
                  documents={newDocuments}
                  disabled={isSubmitting}
                  onChange={setNewDocuments}
                />
              </div>
            )}
          </div>

          <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
            {formStep > 1 && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setFormStep((prev) => (prev === 3 ? 2 : 1));
                  formBodyRef.current?.scrollTo({ top: 0 });
                }}
                className="h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Back
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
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
                  : isSubmitting
                    ? 'Saving changes…'
                    : 'Save changes'}
            </button>
          </footer>
        </form>
      </section>
    </div>,
    document.body
  );
};

export default EditProviderModal;
