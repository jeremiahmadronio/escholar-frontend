import { useEffect, useState, type KeyboardEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronRight,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import {
  providerScholarshipApi,
  type ScholarshipRequirementPayload,
} from '../../config/api/scholarship.api';

interface CustomDocument {
  id: string;
  name: string;
  checked: boolean;
}

const STEPS = [
  { number: 1, title: 'Metadata', desc: 'Title, slots & benefits' },
  { number: 2, title: 'Eligibility Engine', desc: 'Automated screening rules' },
  { number: 3, title: 'Requirements', desc: 'Document checklist' },
  { number: 4, title: 'Essay Prompts', desc: 'Custom questions & review' },
] as const;

const GWA_PRESETS = [
  { value: '1.25', label: '1.25', hint: 'Cum Laude' },
  { value: '1.50', label: '1.50', hint: 'Honors' },
  { value: '1.75', label: '1.75', hint: 'High' },
  { value: '2.00', label: '2.00', hint: 'Standard' },
  { value: '2.25', label: '2.25', hint: 'Good' },
  { value: '2.50', label: '2.50', hint: 'Moderate' },
  { value: '3.00', label: '3.00', hint: 'Passing' },
] as const;

const TARGET_COURSE_OPTIONS = [
  'All Accredited Programs',
  'STEM / Computer Science & IT',
  'Engineering & Tech',
  'Business & Accountancy',
  'Teacher Education',
  'Health Sciences / Nursing',
  'Arts & Humanities',
  'Social Sciences',
] as const;

const YEAR_LEVEL_OPTIONS = [
  { value: 'ANY', label: 'All Year Levels' },
  { value: 'Incoming Freshman', label: 'Incoming Freshman' },
  { value: '1st Year', label: '1st Year' },
  { value: '2nd Year', label: '2nd Year' },
  { value: '3rd Year', label: '3rd Year' },
  { value: '4th Year', label: '4th Year' },
  { value: '5th Year', label: '5th Year' },
] as const;

const PRIORITY_SECTORS = [
  { key: 'pwd', label: 'Persons with Disability (PWD)' },
  { key: 'fourPs', label: '4Ps Beneficiary' },
  { key: 'indigenous', label: 'Indigenous Peoples (IPs)' },
  { key: 'soloParent', label: 'Solo Parent Dependent' },
  { key: 'ofwChild', label: 'Child of OFW' },
  { key: 'calamity', label: 'Calamity-affected' },
] as const;

const DEFAULT_DOCUMENTS = [
  { key: 'PSA_BIRTH', label: 'PSA Birth Certificate' },
  { key: 'FORM_138', label: 'Form 138 (Report Card)' },
  { key: 'GOOD_MORAL', label: 'Certificate of Good Moral Character' },
  { key: 'ITR_PARENT', label: 'Latest ITR of Parent/Guardian' },
  { key: 'INDIGENCY', label: 'Certificate of Indigency' },
  { key: 'BRGY_RESIDENCY', label: 'Barangay Residency Certificate' },
  { key: 'ENROLLMENT_CERT', label: 'Certificate of Enrollment' },
  { key: 'ID_PHOTO', label: '1x1 ID Photo' },
  { key: 'PHILSYS_ID', label: 'PhilSys / eGovPH ID' },
] as const;

const LIMITS = {
  TITLE: 200,
  DESCRIPTION: 5000,
  CUSTOM_DOC: 150,
  ESSAY_PROMPT: 500,
} as const;

type PrioritySectorKey = (typeof PRIORITY_SECTORS)[number]['key'];
type DocumentKey = (typeof DEFAULT_DOCUMENTS)[number]['key'];

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15';

const labelClass = 'text-xs font-semibold text-slate-700';

const formatCurrencyInput = (raw: string): string => {
  const cleaned = raw.replace(/[^\d.]/g, '');
  if (!cleaned) return '';

  const dotIndex = cleaned.indexOf('.');
  let intPart = dotIndex >= 0 ? cleaned.slice(0, dotIndex) : cleaned;
  const decPart =
    dotIndex >= 0 ? cleaned.slice(dotIndex + 1).replace(/\./g, '').slice(0, 2) : null;

  intPart = intPart.replace(/^0+(?=\d)/, '');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  if (decPart !== null) {
    return `${formattedInt || '0'}.${decPart}`;
  }
  return formattedInt;
};

const parseCurrencyValue = (formatted: string): number | undefined => {
  const stripped = formatted.replace(/,/g, '').trim();
  if (!stripped) return undefined;
  const num = Number(stripped);
  return Number.isFinite(num) ? num : undefined;
};

/** Multi-section form for creating or editing a scholarship program. */
const ProviderCreateScholarshipPage = () => {
  const navigate = useNavigate();
  const { scholarshipId } = useParams();
  const parsedScholarshipId = scholarshipId ? Number(scholarshipId) : null;
  const isEditMode =
    parsedScholarshipId !== null &&
    Number.isSafeInteger(parsedScholarshipId) &&
    parsedScholarshipId > 0;

  const [currentStep, setCurrentStep] = useState(1);
  const [isLoadingInitial, setIsLoadingInitial] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stepError, setStepError] = useState('');

  const [feedback, setFeedback] = useState<{
    open: boolean;
    variant: FeedbackVariant;
    title: string;
    message: string;
    shouldRedirect: boolean;
  }>({
    open: false,
    variant: 'success',
    title: '',
    message: '',
    shouldRedirect: false,
  });

  // Step 1: Metadata
  const [metadata, setMetadata] = useState({
    title: '',
    description: '',
    slots: '',
    startDate: '',
    endDate: '',
    tuitionSubsidy: '',
    monthlyAllowance: '',
    bookAllowance: '',
  });

  // Step 2: Eligibility Engine
  const [eligibility, setEligibility] = useState({
    enforceMinGwa: false,
    minGwa: '2.00',
    targetCourses: ['All Accredited Programs'] as string[],
    maxIncome: '',
    yearLevel: 'ANY',
    prioritySectors: {
      pwd: false,
      fourPs: false,
      indigenous: false,
      soloParent: false,
      ofwChild: false,
      calamity: false,
    } as Record<PrioritySectorKey, boolean>,
  });

  // Step 3: Required Documents
  const [documents, setDocuments] = useState<Record<DocumentKey, boolean>>({
    PSA_BIRTH: false,
    FORM_138: false,
    GOOD_MORAL: false,
    ITR_PARENT: false,
    INDIGENCY: false,
    BRGY_RESIDENCY: false,
    ENROLLMENT_CERT: false,
    ID_PHOTO: false,
    PHILSYS_ID: false,
  });
  const [customDocName, setCustomDocName] = useState('');
  const [customDocsList, setCustomDocsList] = useState<CustomDocument[]>([]);

  // Step 4: Essay Prompts
  const [essayPrompts, setEssayPrompts] = useState<string[]>([]);
  const [newPromptText, setNewPromptText] = useState('');

  const validateStep = (step: number, forPublish: boolean): string | null => {
    if (step === 1) {
      if (!metadata.title.trim()) {
        return 'Please enter a Program Title.';
      }
      if (forPublish) {
        if (!metadata.description.trim()) {
          return 'Please enter a Program Description before publishing.';
        }
        const slotsNum = Number(metadata.slots);
        if (!metadata.slots.trim() || !Number.isInteger(slotsNum) || slotsNum < 1) {
          return 'Please enter a valid number of Slots Available (at least 1).';
        }
        if (!metadata.startDate || !metadata.endDate) {
          return 'Please set both Application Start Date and End Date.';
        }
      }
      if (
        metadata.startDate &&
        metadata.endDate &&
        metadata.endDate < metadata.startDate
      ) {
        return 'Application End Date must be on or after the Start Date.';
      }
    }

    if (step === 2 && eligibility.enforceMinGwa) {
      const gwaNum = Number(eligibility.minGwa);
      if (
        !eligibility.minGwa.trim() ||
        Number.isNaN(gwaNum) ||
        gwaNum < 1.0 ||
        gwaNum > 5.0
      ) {
        return 'Minimum GWA must be between 1.00 and 5.00.';
      }
    }

    if (step === 3 && forPublish) {
      const hasDefaultDoc = Object.values(documents).some(Boolean);
      const hasCustomDoc = customDocsList.some((doc) => doc.checked);
      if (!hasDefaultDoc && !hasCustomDoc) {
        return 'Please select at least one required document before publishing.';
      }
    }

    return null;
  };

  const handleNextStep = () => {
    const error = validateStep(currentStep, false);
    if (error) {
      setStepError(error);
      return;
    }
    setStepError('');
    if (currentStep < 4) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    setStepError('');
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const buildPayload = (publish: boolean) => {
    const selectedSectors = PRIORITY_SECTORS.filter(
      (sector) => eligibility.prioritySectors[sector.key]
    ).map((sector) => sector.label);

    const selectedRequirements: ScholarshipRequirementPayload[] = [
      ...DEFAULT_DOCUMENTS.filter((doc) => documents[doc.key]).map((doc) => ({
        docCode: doc.key,
        label: doc.label,
        isCustom: false,
      })),
      ...customDocsList
        .filter((doc) => doc.checked)
        .map((doc, idx) => ({
          docCode: `CUSTOM_${idx + 1}`,
          label: doc.name,
          isCustom: true,
        })),
    ];

    const slotsParsed = Number(metadata.slots);
    const minGwaParsed = Number(eligibility.minGwa);

    return {
      title: metadata.title.trim(),
      description: metadata.description.trim() || undefined,
      slotsAvailable:
        metadata.slots.trim() && Number.isInteger(slotsParsed) && slotsParsed >= 1
          ? slotsParsed
          : undefined,
      applicationStart: metadata.startDate || undefined,
      applicationEnd: metadata.endDate || undefined,
      tuitionSubsidy: parseCurrencyValue(metadata.tuitionSubsidy),
      monthlyAllowance: parseCurrencyValue(metadata.monthlyAllowance),
      bookAllowance: parseCurrencyValue(metadata.bookAllowance),
      enforceMinGwa: eligibility.enforceMinGwa,
      minGwa:
        eligibility.enforceMinGwa && !Number.isNaN(minGwaParsed)
          ? Number(minGwaParsed.toFixed(2))
          : undefined,
      maxHouseholdIncome: parseCurrencyValue(eligibility.maxIncome),
      yearLevel: eligibility.yearLevel,
      targetCourses: eligibility.targetCourses,
      prioritySectors: selectedSectors,
      requirements: selectedRequirements,
      essayPrompts,
      publish,
    };
  };

  const submitScholarship = async (publish: boolean) => {
    const stepsToCheck = publish ? [1, 2, 3, 4] : [1, 2];
    for (const stepNum of stepsToCheck) {
      const error = validateStep(stepNum, publish);
      if (error) {
        setCurrentStep(stepNum);
        setStepError(error);
        return;
      }
    }

    setStepError('');
    setIsSubmitting(true);
    try {
      const payload = buildPayload(publish);
      const res = isEditMode && parsedScholarshipId
        ? await providerScholarshipApi.updateScholarship(parsedScholarshipId, payload)
        : await providerScholarshipApi.createScholarship(payload);
      setFeedback({
        open: true,
        variant: 'success',
        title: isEditMode
          ? publish
            ? 'Program Updated & Published'
            : 'Draft Updated'
          : publish
            ? 'Scholarship Published'
            : 'Draft Saved',
        message:
          res.message ||
          (publish
            ? 'Your scholarship program is now published and visible to eligible students.'
            : 'Your scholarship program draft has been saved.'),
        shouldRedirect: publish || isEditMode,
      });
    } catch (err) {
      setFeedback({
        open: true,
        variant: 'error',
        title: publish ? 'Publish Failed' : 'Save Draft Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to save scholarship program. Please try again.',
        shouldRedirect: false,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleTargetCourse = (course: string) => {
    setEligibility((prev) => {
      if (course === 'All Accredited Programs') {
        return { ...prev, targetCourses: ['All Accredited Programs'] };
      }

      const withoutAll = prev.targetCourses.filter(
        (c) => c !== 'All Accredited Programs'
      );
      const exists = withoutAll.includes(course);
      const next = exists
        ? withoutAll.filter((c) => c !== course)
        : [...withoutAll, course];

      return {
        ...prev,
        targetCourses: next.length > 0 ? next : ['All Accredited Programs'],
      };
    });
  };

  const handleAddCustomDoc = () => {
    const trimmed = customDocName.trim();
    if (!trimmed) return;
    setCustomDocsList((prev) => [
      ...prev,
      { id: `${Date.now()}-${prev.length}`, name: trimmed, checked: true },
    ]);
    setCustomDocName('');
    setStepError('');
  };

  const handleRemoveCustomDoc = (id: string) => {
    setCustomDocsList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCustomDocKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomDoc();
    }
  };

  const handleAddPrompt = () => {
    const trimmed = newPromptText.trim();
    if (trimmed && essayPrompts.length < 5) {
      setEssayPrompts((prev) => [...prev, trimmed]);
      setNewPromptText('');
    }
  };

  const handlePromptKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddPrompt();
    }
  };

  const handleDeletePrompt = (index: number) => {
    setEssayPrompts((prev) => prev.filter((_, idx) => idx !== index));
  };

  useEffect(() => {
    if (!isEditMode || !parsedScholarshipId) {
      setIsLoadingInitial(false);
      return;
    }

    let cancelled = false;
    setIsLoadingInitial(true);
    void providerScholarshipApi
      .getScholarship(parsedScholarshipId)
      .then((res) => {
        if (cancelled || !res.data) return;
        const data = res.data;
        setMetadata({
          title: data.title ?? '',
          description: data.description ?? '',
          slots: data.slotsAvailable !== null ? String(data.slotsAvailable) : '',
          startDate: data.applicationStart ?? '',
          endDate: data.applicationEnd ?? '',
          tuitionSubsidy:
            data.tuitionSubsidy !== null
              ? formatCurrencyInput(String(data.tuitionSubsidy))
              : '',
          monthlyAllowance:
            data.monthlyAllowance !== null
              ? formatCurrencyInput(String(data.monthlyAllowance))
              : '',
          bookAllowance:
            data.bookAllowance !== null
              ? formatCurrencyInput(String(data.bookAllowance))
              : '',
        });

        const sectorState: Record<PrioritySectorKey, boolean> = {
          pwd: false,
          fourPs: false,
          indigenous: false,
          soloParent: false,
          ofwChild: false,
          calamity: false,
        };
        PRIORITY_SECTORS.forEach((s) => {
          if (data.prioritySectors.includes(s.label)) {
            sectorState[s.key] = true;
          }
        });

        setEligibility({
          enforceMinGwa: data.enforceMinGwa,
          minGwa: data.minGwa !== null ? data.minGwa.toFixed(2) : '2.00',
          targetCourses:
            data.targetCourses.length > 0
              ? data.targetCourses
              : ['All Accredited Programs'],
          maxIncome:
            data.maxHouseholdIncome !== null
              ? formatCurrencyInput(String(data.maxHouseholdIncome))
              : '',
          yearLevel: data.yearLevel || 'ANY',
          prioritySectors: sectorState,
        });

        const docState: Record<DocumentKey, boolean> = {
          PSA_BIRTH: false,
          FORM_138: false,
          GOOD_MORAL: false,
          ITR_PARENT: false,
          INDIGENCY: false,
          BRGY_RESIDENCY: false,
          ENROLLMENT_CERT: false,
          ID_PHOTO: false,
          PHILSYS_ID: false,
        };
        const customDocs: CustomDocument[] = [];
        data.requirements.forEach((req, idx) => {
          const matchedDefault = DEFAULT_DOCUMENTS.find(
            (d) => d.key === req.docCode
          );
          if (matchedDefault && !req.isCustom) {
            docState[matchedDefault.key] = true;
          } else {
            customDocs.push({
              id: `existing-${req.id}-${idx}`,
              name: req.label,
              checked: true,
            });
          }
        });
        setDocuments(docState);
        setCustomDocsList(customDocs);
        setEssayPrompts(data.essayPrompts.map((p) => p.prompt));
      })
      .catch((err) => {
        if (cancelled) return;
        setStepError(
          err instanceof Error
            ? err.message
            : 'Unable to load scholarship program for editing.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoadingInitial(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditMode, parsedScholarshipId]);

  if (isLoadingInitial) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
        <span className="inline-flex items-center gap-2">
          <LoaderCircle size={16} className="animate-spin text-primary" />
          Loading scholarship program...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Program Builder Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isEditMode ? 'Edit Scholarship' : 'Create a Scholarship'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isEditMode
              ? 'Program Builder · Update your scholarship details, eligibility, and requirements'
              : 'Program Builder · Publish a new scholarship program with custom requirements'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => submitScholarship(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={14} />
            Save draft
          </button>
        </div>
      </div>

      {/* Multi-Step Wizard Progress Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:px-6 sm:py-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {STEPS.map((step, index) => {
            const isActive = currentStep === step.number;
            const isCompleted = currentStep > step.number;

            return (
              <div
                key={step.number}
                className="flex flex-1 items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setStepError('');
                    setCurrentStep(step.number);
                  }}
                  className="flex items-center gap-3 text-left focus:outline-none"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                      isCompleted
                        ? 'bg-primary text-white'
                        : isActive
                          ? 'bg-primary text-white ring-4 ring-primary/15'
                          : 'border border-slate-300 bg-slate-50 text-slate-500 hover:border-slate-400'
                    }`}
                  >
                    {isCompleted ? <Check size={16} /> : step.number}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        isActive || isCompleted
                          ? 'text-primary'
                          : 'text-slate-500'
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {step.desc}
                    </p>
                  </div>
                </button>

                {index < STEPS.length - 1 && (
                  <div
                    className={`mx-2 hidden h-0.5 flex-1 rounded-full transition-colors md:block ${
                      currentStep > step.number
                        ? 'bg-primary'
                        : 'bg-slate-200'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Step Content Card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="p-5 sm:p-7">
          {stepError && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              <AlertCircle size={16} className="shrink-0 text-rose-600" />
              <span>{stepError}</span>
            </div>
          )}

          {/* STEP 1: METADATA */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Program Metadata
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Public information shown to applicants across the eScholar network.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="prog-title" className={labelClass}>
                      Program Title <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] font-medium text-slate-400">
                      {metadata.title.length}/{LIMITS.TITLE}
                    </span>
                  </div>
                  <input
                    id="prog-title"
                    type="text"
                    maxLength={LIMITS.TITLE}
                    className={inputClass}
                    value={metadata.title}
                    onChange={(e) => {
                      setStepError('');
                      setMetadata({ ...metadata, title: e.target.value });
                    }}
                    placeholder="e.g. Laguna STEM Excellence Grant 2027"
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="prog-desc" className={labelClass}>
                      Description <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] font-medium text-slate-400">
                      {metadata.description.length}/{LIMITS.DESCRIPTION}
                    </span>
                  </div>
                  <textarea
                    id="prog-desc"
                    rows={4}
                    maxLength={LIMITS.DESCRIPTION}
                    className={inputClass}
                    value={metadata.description}
                    onChange={(e) => {
                      setStepError('');
                      setMetadata({ ...metadata, description: e.target.value });
                    }}
                    placeholder="Purpose, coverage and obligations of the grant..."
                  />
                </div>

                <div>
                  <label htmlFor="prog-slots" className={`${labelClass} mb-1.5 block`}>
                    Slots Available <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="prog-slots"
                    type="number"
                    min={1}
                    className={inputClass}
                    value={metadata.slots}
                    onChange={(e) => {
                      setStepError('');
                      setMetadata({ ...metadata, slots: e.target.value });
                    }}
                    placeholder="500"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prog-start" className={`${labelClass} mb-1.5 block`}>
                      Application Start Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="prog-start"
                      type="date"
                      className={inputClass}
                      value={metadata.startDate}
                      onChange={(e) => {
                        setStepError('');
                        setMetadata({ ...metadata, startDate: e.target.value });
                      }}
                    />
                  </div>
                  <div>
                    <label htmlFor="prog-end" className={`${labelClass} mb-1.5 block`}>
                      Application End Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="prog-end"
                      type="date"
                      className={inputClass}
                      value={metadata.endDate}
                      onChange={(e) => {
                        setStepError('');
                        setMetadata({ ...metadata, endDate: e.target.value });
                      }}
                    />
                  </div>
                </div>

                {/* Display-only grant benefits */}
                <div className="pt-2 md:col-span-2">
                  <div className="border-t border-slate-100 pt-4">
                    <h3 className="text-sm font-bold text-slate-900">
                      Grant Benefits{' '}
                      <span className="font-normal text-slate-400">
                        (Optional · Displayed to applicants for reference only)
                      </span>
                    </h3>
                  </div>
                </div>

                <div>
                  <label htmlFor="prog-tuition" className={`${labelClass} mb-1.5 block`}>
                    Tuition Subsidy (per semester)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-500">
                      ₱
                    </span>
                    <input
                      id="prog-tuition"
                      type="text"
                      inputMode="decimal"
                      className={`${inputClass} pl-8`}
                      value={metadata.tuitionSubsidy}
                      onChange={(e) =>
                        setMetadata({
                          ...metadata,
                          tuitionSubsidy: formatCurrencyInput(e.target.value),
                        })
                      }
                      placeholder="40,000"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="prog-allowance" className={`${labelClass} mb-1.5 block`}>
                    Monthly Allowance
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-500">
                      ₱
                    </span>
                    <input
                      id="prog-allowance"
                      type="text"
                      inputMode="decimal"
                      className={`${inputClass} pl-8`}
                      value={metadata.monthlyAllowance}
                      onChange={(e) =>
                        setMetadata({
                          ...metadata,
                          monthlyAllowance: formatCurrencyInput(e.target.value),
                        })
                      }
                      placeholder="5,000"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="prog-book" className={`${labelClass} mb-1.5 block`}>
                    Book &amp; Connectivity Allowance (optional)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-500">
                      ₱
                    </span>
                    <input
                      id="prog-book"
                      type="text"
                      inputMode="decimal"
                      className={`${inputClass} pl-8`}
                      value={metadata.bookAllowance}
                      onChange={(e) =>
                        setMetadata({
                          ...metadata,
                          bookAllowance: formatCurrencyInput(e.target.value),
                        })
                      }
                      placeholder="3,000"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ELIGIBILITY ENGINE */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Eligibility Engine
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Applications are auto-screened against these rules before human review.
                </p>
              </div>

              {/* Minimum GWA Toggle */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Enforce minimum GWA
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Applicants below the grade threshold are auto-declined.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={eligibility.enforceMinGwa}
                  onClick={() => {
                    setStepError('');
                    setEligibility({
                      ...eligibility,
                      enforceMinGwa: !eligibility.enforceMinGwa,
                    });
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary/25 ${
                    eligibility.enforceMinGwa ? 'bg-primary' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      eligibility.enforceMinGwa
                        ? 'translate-x-5'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {eligibility.enforceMinGwa && (
                <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        Minimum GWA Threshold (1.00 = Highest, 5.00 = Lowest)
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Pick a quick preset or type an exact GWA value.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        GWA
                      </span>
                      <input
                        type="number"
                        step="0.05"
                        min="1.00"
                        max="5.00"
                        value={eligibility.minGwa}
                        onChange={(e) => {
                          setStepError('');
                          setEligibility({
                            ...eligibility,
                            minGwa: e.target.value,
                          });
                        }}
                        className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-center text-sm font-bold text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {GWA_PRESETS.map((preset) => {
                      const active = eligibility.minGwa === preset.value;
                      return (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => {
                            setStepError('');
                            setEligibility({
                              ...eligibility,
                              minGwa: preset.value,
                            });
                          }}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                            active
                              ? 'border-primary bg-primary text-white shadow-2xs'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-primary/40 hover:text-primary'
                          }`}
                        >
                          {preset.label}{' '}
                          <span
                            className={
                              active ? 'text-blue-100' : 'text-slate-400'
                            }
                          >
                            · {preset.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Target Courses Multi-Select */}
              <div className="space-y-2.5">
                <div>
                  <label className={labelClass}>
                    Target Courses{' '}
                    <span className="font-normal text-slate-400">
                      (Select one or more)
                    </span>
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {TARGET_COURSE_OPTIONS.map((course) => {
                    const selected =
                      eligibility.targetCourses.includes(course);
                    return (
                      <label
                        key={course}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all ${
                          selected
                            ? 'border-primary bg-blue-50/60 text-primary ring-1 ring-primary/20'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => handleToggleTargetCourse(course)}
                          className="h-4 w-4 rounded border-slate-300 accent-primary"
                        />
                        <span>{course}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label htmlFor="elig-year" className={`${labelClass} mb-1.5 block`}>
                    Year Level
                  </label>
                  <select
                    id="elig-year"
                    className={inputClass}
                    value={eligibility.yearLevel}
                    onChange={(e) =>
                      setEligibility({
                        ...eligibility,
                        yearLevel: e.target.value,
                      })
                    }
                  >
                    {YEAR_LEVEL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="elig-income" className={`${labelClass} mb-1.5 block`}>
                    Max Household Income (annual, optional)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-500">
                      ₱
                    </span>
                    <input
                      id="elig-income"
                      type="text"
                      inputMode="decimal"
                      className={`${inputClass} pl-8`}
                      value={eligibility.maxIncome}
                      onChange={(e) =>
                        setEligibility({
                          ...eligibility,
                          maxIncome: formatCurrencyInput(e.target.value),
                        })
                      }
                      placeholder="300,000"
                    />
                  </div>
                </div>

                <div>
                  <label className={`${labelClass} mb-1.5 block`}>
                    Residency Coverage
                  </label>
                  <div className="flex h-[42px] items-center rounded-lg border border-slate-200 bg-slate-100/80 px-3.5 text-sm font-medium text-slate-700">
                    Nationwide (Philippines)
                  </div>
                </div>
              </div>

              {/* Priority Sectors */}
              <div className="space-y-3 pt-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Priority Sectors
                  </h3>
                  <p className="text-xs text-slate-500">
                    Qualified applicants in these sectors receive scoring weight.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {PRIORITY_SECTORS.map((sector) => {
                    const checked = eligibility.prioritySectors[sector.key];
                    return (
                      <label
                        key={sector.key}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-medium transition-all ${
                          checked
                            ? 'border-primary bg-blue-50/60 text-primary ring-1 ring-primary/20'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setEligibility({
                              ...eligibility,
                              prioritySectors: {
                                ...eligibility.prioritySectors,
                                [sector.key]: e.target.checked,
                              },
                            })
                          }
                          className="h-4 w-4 rounded border-slate-300 accent-primary"
                        />
                        <span>{sector.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: REQUIREMENTS */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Required Documents
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Applicants must upload every checked item before submitting their application.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DEFAULT_DOCUMENTS.map((doc) => {
                  const checked = documents[doc.key];
                  return (
                    <label
                      key={doc.key}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all ${
                        checked
                          ? 'border-primary bg-blue-50/60 ring-1 ring-primary/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setStepError('');
                          setDocuments({
                            ...documents,
                            [doc.key]: e.target.checked,
                          });
                        }}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-primary"
                      />
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            checked ? 'text-primary' : 'text-slate-900'
                          }`}
                        >
                          {doc.label}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          PDF or image · max 10MB
                        </p>
                      </div>
                    </label>
                  );
                })}

                {customDocsList.map((doc) => (
                  <div
                    key={doc.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all ${
                      doc.checked
                        ? 'border-primary bg-blue-50/60 ring-1 ring-primary/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={doc.checked}
                      onChange={(e) => {
                        setStepError('');
                        setCustomDocsList((prev) =>
                          prev.map((item) =>
                            item.id === doc.id
                              ? { ...item, checked: e.target.checked }
                              : item
                          )
                        );
                      }}
                      className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-300 accent-primary"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          doc.checked ? 'text-primary' : 'text-slate-900'
                        }`}
                      >
                        {doc.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Custom · PDF or image · max 10MB
                      </p>
                    </div>
                    <button
                      type="button"
                      title="Remove custom requirement"
                      onClick={() => handleRemoveCustomDoc(doc.id)}
                      className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    maxLength={LIMITS.CUSTOM_DOC}
                    className={`${inputClass} bg-white`}
                    placeholder="Enter custom requirement name (e.g. Barangay Clearance)..."
                    value={customDocName}
                    onChange={(e) => setCustomDocName(e.target.value)}
                    onKeyDown={handleCustomDocKeyDown}
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomDoc}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                  >
                    <Plus size={16} />
                    Add Requirement
                  </button>
                </div>
                <p className="text-right text-[11px] font-medium text-slate-400">
                  {customDocName.length}/{LIMITS.CUSTOM_DOC}
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: ESSAY PROMPTS */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Custom Essay Prompts
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Up to 5 prompts, 500 words maximum limit each.
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {essayPrompts.length}/5 prompts
                </span>
              </div>

              {essayPrompts.length > 0 ? (
                <div className="space-y-2.5">
                  {essayPrompts.map((prompt, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <p className="text-sm font-medium text-slate-800">
                          {prompt}
                        </p>
                      </div>
                      <button
                        type="button"
                        title="Delete prompt"
                        onClick={() => handleDeletePrompt(idx)}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-400">
                  No essay prompts added yet. Add up to 5 custom prompts below.
                </div>
              )}

              {essayPrompts.length < 5 && (
                <div className="space-y-1.5">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="text"
                      maxLength={LIMITS.ESSAY_PROMPT}
                      className={inputClass}
                      placeholder="e.g. What are your career aspirations in the next 5 years?"
                      value={newPromptText}
                      onChange={(e) => setNewPromptText(e.target.value)}
                      onKeyDown={handlePromptKeyDown}
                    />
                    <button
                      type="button"
                      onClick={handleAddPrompt}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
                    >
                      <Plus size={16} />
                      Add
                    </button>
                  </div>
                  <p className="text-right text-[11px] font-medium text-slate-400">
                    {newPromptText.length}/{LIMITS.ESSAY_PROMPT}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation Bar */}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-7">
          <button
            type="button"
            disabled={currentStep === 1 || isSubmitting}
            onClick={handlePrevStep}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Back
          </button>

          <span className="text-xs font-semibold text-slate-500">
            Step {currentStep} of 4
          </span>

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              Continue
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => submitScholarship(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Publishing...
                </>
              ) : (
                'Publish program'
              )}
            </button>
          )}
        </div>
      </div>

      <FeedbackModal
        open={feedback.open}
        variant={feedback.variant}
        title={feedback.title}
        message={feedback.message}
        onClose={() => {
          const redirect = feedback.shouldRedirect;
          setFeedback((prev) => ({ ...prev, open: false }));
          if (redirect) {
            navigate('/provider/programs');
          }
        }}
      />
    </div>
  );
};

export default ProviderCreateScholarshipPage;
