import { useRef, useState, type DragEvent } from 'react';
import {
  CheckCircle2,
  FileText,
  Plus,
  Trash2,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';
import {
  DOCUMENT_TYPES,
  type OrganizationType,
  type ProviderDocumentRow,
  type ProviderDocumentType,
} from '../providers/provider.types';
import { formControlClass } from './FormField';

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB (matches backend FileStorageService)
const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

type Recommendation =
  | ProviderDocumentType
  | { either: [ProviderDocumentType, ProviderDocumentType] };

const RECOMMENDED_DOCUMENTS: Record<OrganizationType, Recommendation[]> = {
  NATIONAL_AGENCY: [
    { either: ['GOV_CHARTER', 'ORDINANCE'] },
    'AUTH_LETTER',
    'REP_ID',
  ],
  LGU: [{ either: ['GOV_CHARTER', 'ORDINANCE'] }, 'AUTH_LETTER', 'REP_ID'],
  SUC_LUC: [{ either: ['GOV_CHARTER', 'SEC_CERT'] }, 'AUTH_LETTER', 'REP_ID'],
  SCHOOL: [{ either: ['GOV_CHARTER', 'SEC_CERT'] }, 'AUTH_LETTER', 'REP_ID'],
  GOCC: ['GOV_CHARTER', 'AUTH_LETTER', 'REP_ID'],
  PRIVATE_FOUNDATION: [
    'SEC_CERT',
    'BIR_2303',
    'SEC_GIS',
    'AUTH_LETTER',
    'REP_ID',
  ],
  CORP_FOUNDATION: [
    'SEC_CERT',
    'BIR_2303',
    'SEC_GIS',
    'AUTH_LETTER',
    'REP_ID',
  ],
  NGO: ['SEC_CERT', 'BIR_2303', 'SEC_GIS', 'AUTH_LETTER', 'REP_ID'],
};

interface ProviderDocumentsStepProps {
  organizationType: OrganizationType;
  documents: ProviderDocumentRow[];
  disabled: boolean;
  onChange: (documents: ProviderDocumentRow[]) => void;
}

const documentLabel = (type: ProviderDocumentType) =>
  DOCUMENT_TYPES.find((item) => item.value === type)?.label ?? type;

const isAllowedFile = (file: File) =>
  ALLOWED_DOCUMENT_TYPES.includes(file.type);

const formatFileSize = (size: number) =>
  size >= 1024 * 1024
    ? `${(size / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;

/** Multi-file document upload step for attaching provider verification records. */
const ProviderDocumentsStep = ({
  organizationType,
  documents,
  disabled,
  onChange,
}: ProviderDocumentsStepProps) => {
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});
  const bulkInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const attachedTypes = new Set(
    documents
      .filter((document) => document.docType && document.file)
      .map((document) => document.docType)
  );

  const recommendations = RECOMMENDED_DOCUMENTS[organizationType];
  const recommendedChips: ProviderDocumentType[] = recommendations.flatMap(
    (rec) => (typeof rec === 'string' ? [rec] : rec.either)
  );

  const coveredCount = recommendations.filter((recommendation) => {
    const types =
      typeof recommendation === 'string'
        ? [recommendation]
        : recommendation.either;
    return types.some((type) => attachedTypes.has(type));
  }).length;

  const filesAdded = documents.filter((document) => document.file).length;

  const updateDocument = (
    id: string,
    update: Partial<ProviderDocumentRow>
  ) => {
    onChange(
      documents.map((document) =>
        document.id === id
          ? {
              ...document,
              ...update,
              status: 'pending',
              error:
                update.error === undefined ? undefined : update.error,
            }
          : document
      )
    );
  };

  const addDocument = (
    docType: ProviderDocumentType | '' = '',
    file: File | null = null
  ) => {
    const id = crypto.randomUUID();
    let error: string | undefined;
    let validFile: File | null = file;

    if (file) {
      if (!isAllowedFile(file)) {
        error = 'Use PDF, JPG, PNG, or WEBP only.';
        validFile = null;
      } else if (file.size > MAX_DOCUMENT_BYTES) {
        error = 'File exceeds 10 MB limit.';
        validFile = null;
      }
    }

    onChange([
      ...documents,
      {
        id,
        docType,
        file: validFile,
        expiresAt: '',
        status: 'pending',
        error,
      },
    ]);
  };

  const handleFilesAdded = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const newRows: ProviderDocumentRow[] = Array.from(fileList).map((file) => {
      let error: string | undefined;
      let validFile: File | null = file;

      if (!isAllowedFile(file)) {
        error = 'Use PDF, JPG, PNG, or WEBP only.';
        validFile = null;
      } else if (file.size > MAX_DOCUMENT_BYTES) {
        error = 'File exceeds 10 MB limit.';
        validFile = null;
      }

      return {
        id: crypto.randomUUID(),
        docType: '',
        file: validFile,
        expiresAt: '',
        status: 'pending',
        error,
      };
    });

    onChange([...documents, ...newRows]);
  };

  const removeDocument = (document: ProviderDocumentRow) => {
    onChange(documents.filter((item) => item.id !== document.id));
    if (fileInputs.current[document.id]) {
      fileInputs.current[document.id]!.value = '';
    }
  };

  const chooseFile = (document: ProviderDocumentRow, file: File | null) => {
    if (!file) return;
    if (!isAllowedFile(file)) {
      updateDocument(document.id, {
        error: 'Use PDF, JPG, PNG, or WEBP only.',
      });
      if (fileInputs.current[document.id]) {
        fileInputs.current[document.id]!.value = '';
      }
      return;
    }
    if (file.size > MAX_DOCUMENT_BYTES) {
      updateDocument(document.id, {
        error: 'File exceeds 10 MB limit.',
      });
      if (fileInputs.current[document.id]) {
        fileInputs.current[document.id]!.value = '';
      }
      return;
    }
    updateDocument(document.id, { file, error: undefined });
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    handleFilesAdded(event.dataTransfer.files);
  };

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Supporting documents{' '}
            <span className="font-normal text-slate-500">(optional)</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Upload PDF, JPG, PNG, or WEBP up to 10 MB each. You can also skip
            this step and upload later.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-white px-2.5 py-1 text-slate-700 ring-1 ring-slate-200">
            {filesAdded} {filesAdded === 1 ? 'file' : 'files'} ready
          </span>
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-primary ring-1 ring-blue-100">
            {coveredCount}/{recommendations.length} recommended
          </span>
        </div>
      </div>

      {/* Quick-add recommended document chips */}
      <div>
        <p className="mb-2 text-xs font-semibold text-slate-700">
          Quick add recommended documents
        </p>
        <div className="flex flex-wrap gap-2">
          {recommendedChips.map((type) => {
            const isAttached = attachedTypes.has(type);
            return (
              <button
                key={type}
                type="button"
                disabled={disabled}
                onClick={() => addDocument(type)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                  isAttached
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-primary/40 hover:bg-blue-50/50 hover:text-primary'
                }`}
              >
                {isAttached ? (
                  <CheckCircle2 size={14} className="text-emerald-600" />
                ) : (
                  <Plus size={14} />
                )}
                {documentLabel(type)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Drag & drop zone */}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
          isDragging
            ? 'border-primary bg-blue-50/60'
            : 'border-slate-300 bg-white hover:border-slate-400'
        }`}
      >
        <input
          ref={bulkInputRef}
          type="file"
          multiple
          accept="application/pdf,image/jpeg,image/png,image/webp"
          disabled={disabled}
          onChange={(event) => {
            handleFilesAdded(event.target.files);
            event.target.value = '';
          }}
          className="sr-only"
        />
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-primary">
          <UploadCloud size={20} />
        </div>
        <p className="mt-2.5 text-sm font-semibold text-slate-800">
          Drag and drop files here, or{' '}
          <button
            type="button"
            disabled={disabled}
            onClick={() => bulkInputRef.current?.click()}
            className="text-primary underline-offset-2 hover:underline disabled:opacity-50"
          >
            browse files
          </button>
        </p>
        <p className="mt-1 text-xs text-slate-500">
          You can select multiple files at once, then pick each document type below.
        </p>
      </div>

      {/* Attached Document Cards */}
      {documents.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Attached documents ({documents.length})
            </h4>
            <button
              type="button"
              disabled={disabled}
              onClick={() => addDocument()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
            >
              <Plus size={14} />
              Add another row
            </button>
          </div>

          <div className="space-y-2.5">
            {documents.map((document, index) => {
              const labelId = `document-${document.id}`;
              const typeError =
                document.file && !document.docType
                  ? 'Select a document type.'
                  : '';
              const fileError =
                document.error ||
                (document.docType && !document.file
                  ? 'Attach a file.'
                  : '');

              return (
                <div
                  key={document.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    document.status === 'uploaded'
                      ? 'border-emerald-200 bg-emerald-50/30'
                      : document.status === 'failed' || typeError || fileError
                        ? 'border-red-200 bg-red-50/20'
                        : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-start">
                    {/* Document Type */}
                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`${labelId}-type`}
                        className="block text-xs font-medium text-slate-700"
                      >
                        Document type
                      </label>
                      <select
                        id={`${labelId}-type`}
                        value={document.docType}
                        disabled={disabled}
                        onChange={(event) => {
                          const type =
                            DOCUMENT_TYPES.find(
                              (item) => item.value === event.target.value
                            )?.value ?? '';
                          updateDocument(document.id, { docType: type });
                        }}
                        className={`${formControlClass} mt-1 ${
                          typeError ? 'border-red-400' : ''
                        }`}
                      >
                        <option value="">Select type...</option>
                        {DOCUMENT_TYPES.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                      {typeError && (
                        <p className="mt-1 text-xs text-red-600">{typeError}</p>
                      )}
                    </div>

                    {/* File Picker / Preview */}
                    <div className="sm:col-span-5">
                      <span className="block text-xs font-medium text-slate-700">
                        File
                      </span>
                      <input
                        ref={(element) => {
                          fileInputs.current[document.id] = element;
                        }}
                        id={`${labelId}-file`}
                        type="file"
                        accept="application/pdf,image/jpeg,image/png,image/webp"
                        disabled={disabled}
                        onChange={(event) =>
                          chooseFile(
                            document,
                            event.target.files?.[0] ?? null
                          )
                        }
                        className="sr-only"
                      />
                      {document.file ? (
                        <div className="mt-1 flex h-11 items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3">
                          <FileText
                            size={16}
                            className="shrink-0 text-primary"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-800">
                              {document.file.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatFileSize(document.file.size)}
                            </p>
                          </div>
                          <label
                            htmlFor={`${labelId}-file`}
                            className="shrink-0 cursor-pointer text-xs font-semibold text-primary hover:underline"
                          >
                            Change
                          </label>
                        </div>
                      ) : (
                        <label
                          htmlFor={`${labelId}-file`}
                          className={`mt-1 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 text-xs font-semibold transition-colors ${
                            fileError
                              ? 'border-red-300 bg-red-50/50 text-red-700'
                              : 'border-slate-300 bg-slate-50/50 text-slate-600 hover:border-primary hover:text-primary'
                          }`}
                        >
                          <UploadCloud size={15} />
                          Choose file
                        </label>
                      )}
                      {fileError && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
                          <AlertCircle size={12} />
                          {fileError}
                        </p>
                      )}
                    </div>

                    {/* Expiry Date + Remove */}
                    <div className="flex items-end gap-2 sm:col-span-3">
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={`${labelId}-expiry`}
                          className="block text-xs font-medium text-slate-700"
                        >
                          Expiry{' '}
                          <span className="font-normal text-slate-400">
                            (opt.)
                          </span>
                        </label>
                        <input
                          id={`${labelId}-expiry`}
                          type="date"
                          value={document.expiresAt}
                          disabled={disabled}
                          onChange={(event) =>
                            updateDocument(document.id, {
                              expiresAt: event.target.value,
                            })
                          }
                          className={`${formControlClass} mt-1`}
                        />
                      </div>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => removeDocument(document)}
                        aria-label={`Remove document ${index + 1}`}
                        title="Remove document"
                        className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderDocumentsStep;
