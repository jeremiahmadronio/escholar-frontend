import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

interface ProviderLogoUploadProps {
  file: File | null;
  existingLogoUrl?: string | null;
  error: string;
  disabled: boolean;
  onChange: (file: File | null) => void;
  onError: (message: string) => void;
}

/** Image picker and preview control for uploading a provider organization logo. */
const ProviderLogoUpload = ({
  file,
  existingLogoUrl = null,
  error,
  disabled,
  onChange,
  onError,
}: ProviderLogoUploadProps) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [existingFailed, setExistingFailed] = useState(false);
  const previewUrlRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayedPreview = previewUrl ?? (!existingFailed ? existingLogoUrl : null);

  const setPreview = (nextFile: File | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = nextFile ? URL.createObjectURL(nextFile) : null;
    previewUrlRef.current = url;
    setPreviewUrl(url);

    onChange(nextFile);
  };

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    []
  );

  const chooseFile = (nextFile: File | undefined) => {
    if (!nextFile) return;
    if (!ALLOWED_LOGO_TYPES.includes(nextFile.type)) {
      onError('Choose a PNG, JPG, or WebP image.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (nextFile.size > MAX_LOGO_BYTES) {
      onError('The organization logo must be 2 MB or smaller.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    onError('');
    setPreview(nextFile);
  };

  return (
    <div>
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white">
          {displayedPreview ? (
            <img
              src={displayedPreview}
              alt="Organization logo preview"
              onError={() => {
                if (!previewUrl) setExistingFailed(true);
              }}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImagePlus className="text-slate-400" size={26} aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <label
            htmlFor="organizationLogo"
            className="block text-sm font-medium leading-5 text-slate-700"
          >
            Organization logo
            <span className="ml-1 text-xs font-normal text-slate-500">
              (optional)
            </span>
          </label>
          <p className="mt-1 text-xs text-slate-500">
            PNG, JPG, or WebP. Maximum file size: 2 MB.
          </p>
          {file && (
            <p className="mt-1 truncate text-xs text-slate-600">
              {file.name} · {(file.size / 1024).toFixed(0)} KB
            </p>
          )}
          {error && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="organizationLogo"
            className={`cursor-pointer rounded-lg border border-primary/20 bg-white px-3.5 py-2 text-sm font-semibold text-primary transition-colors hover:bg-blue-50 ${
              disabled ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {file || displayedPreview ? 'Change image' : 'Choose image'}
          </label>
          {file && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setPreview(null);
                onError('');
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm font-medium text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-50"
            >
              <X size={15} aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          id="organizationLogo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={disabled}
          aria-describedby={error ? 'organizationLogo-error' : undefined}
          aria-invalid={Boolean(error)}
          onChange={(event) => chooseFile(event.target.files?.[0])}
          className="sr-only"
        />
      </div>
      {error && <span id="organizationLogo-error" className="sr-only">{error}</span>}
    </div>
  );
};

export default ProviderLogoUpload;
