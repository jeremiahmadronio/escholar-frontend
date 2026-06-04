import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  maxLength?: number;
  value?: string;
  helperText?: string;
  warningText?: string;
  error?: string;
  children: (controlProps: {
    id: string;
    'aria-describedby'?: string;
    'aria-invalid': boolean;
  }) => ReactNode;
}

export const formControlClass =
  'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';

export const formControlErrorClass =
  'border-red-400 focus:border-red-500 focus:ring-red-100';

/** Labeled form field wrapper with optional required indicator and inline error message. */
export function FormField({
  id,
  label,
  required = false,
  maxLength,
  value = '',
  helperText,
  warningText,
  error,
  children,
}: FormFieldProps) {
  const describedBy = [
    error ? `${id}-error` : null,
    helperText ? `${id}-helper` : null,
    warningText ? `${id}-warning` : null,
    maxLength ? `${id}-counter` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="block text-sm font-medium leading-5 text-slate-700"
      >
        {label}
        {required ? (
          <span className="ml-1 text-rose-600" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ml-1 text-xs font-normal text-slate-500">
            (optional)
          </span>
        )}
      </label>
      {children({
          id,
          'aria-describedby': describedBy || undefined,
          'aria-invalid': Boolean(error),
      })}
      <div className="mt-1 flex min-h-5 items-start justify-between gap-3 text-xs">
        <div className="min-w-0 flex-1">
          {error ? (
            <p id={`${id}-error`} className="text-red-600" role="alert">
              {error}
            </p>
          ) : helperText ? (
            <p id={`${id}-helper`} className="text-slate-500">
              {helperText}
            </p>
          ) : (
            <span aria-hidden="true">{'\u00a0'}</span>
          )}
          {warningText && (
            <p id={`${id}-warning`} className="mt-1 text-amber-700" role="note">
              {warningText}
            </p>
          )}
        </div>
        {maxLength ? (
          <span
            id={`${id}-counter`}
            className="shrink-0 text-right text-xs text-slate-500"
            aria-label={`${value.length} of ${maxLength} characters`}
          >
            {value.length}/{maxLength}
          </span>
        ) : (
          <span aria-hidden="true" className="shrink-0">
            {'\u00a0'}
          </span>
        )}
      </div>
    </div>
  );
}
