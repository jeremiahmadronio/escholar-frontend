import { apiClient } from './client';
import { studentApplicationApi } from './application.api';

export {
  studentApplicationApi,
  providerApplicationApi,
  type StudentApplicationSubmitResponse,
  type StudentApplicationStats,
  type StudentApplicationSummary,
  type StudentApplicationDetail,
  type TorVerificationResponse,
  type ProviderApplicationStats,
  type ProviderApplicationSummary,
  type ProviderApplicationDetail,
  type ApplicationMessageItem,
  type ProviderScholarItem,
} from './application.api';

export interface ScholarshipRequirementPayload {
  docCode: string;
  label: string;
  isCustom: boolean;
}

export interface CreateScholarshipPayload {
  title: string;
  description?: string;
  slotsAvailable?: number;
  applicationStart?: string;
  applicationEnd?: string;
  tuitionSubsidy?: number;
  monthlyAllowance?: number;
  bookAllowance?: number;
  enforceMinGwa: boolean;
  minGwa?: number;
  maxHouseholdIncome?: number;
  yearLevel: string;
  targetCourses: string[];
  prioritySectors: string[];
  requirements: ScholarshipRequirementPayload[];
  essayPrompts: string[];
  publish: boolean;
}

export interface ScholarshipResponse {
  id: number;
  title: string;
  description: string | null;
  slotsAvailable: number | null;
  applicationStart: string | null;
  applicationEnd: string | null;
  tuitionSubsidy: number | null;
  monthlyAllowance: number | null;
  bookAllowance: number | null;
  enforceMinGwa: boolean;
  minGwa: number | null;
  maxHouseholdIncome: number | null;
  yearLevel: string;
  residencyType: string;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  targetCourses: string[];
  prioritySectors: string[];
  requirements: Array<{
    id: number;
    docCode: string;
    label: string;
    isCustom: boolean;
    sortOrder: number;
  }>;
  essayPrompts: Array<{
    id: number;
    prompt: string;
    maxWords: number;
    sortOrder: number;
  }>;
}

export interface ProviderScholarshipKpi {
  publishedPrograms: number;
  draftPrograms: number;
  pausedPrograms: number;
  closedPrograms: number;
  totalSlotsOffered: number;
  totalApplicants: number;
  filledSlots: number;
  slotUtilizationPercent: number;
}

export interface ProviderScholarshipSummary {
  id: number;
  title: string;
  status: string;
  slotsAvailable: number | null;
  filledSlots: number;
  applicantCount: number;
  applicationStart: string | null;
  applicationEnd: string | null;
  yearLevel: string;
  targetCourses: string[];
  createdAt: string;
}

export interface StudentScholarshipSummary {
  id: number;
  title: string;
  description: string | null;
  providerName: string;
  organizationType: string;
  tuitionSubsidy: number | null;
  monthlyAllowance: number | null;
  bookAllowance: number | null;
  enforceMinGwa: boolean;
  minGwa: number | null;
  slotsAvailable: number | null;
  slotsLeft: number;
  applicationStart: string | null;
  applicationEnd: string | null;
  yearLevel: string;
  targetCourses: string[];
  prioritySectors: string[];
  eligible: boolean;
  matchScore: number;
  matchReasons: string[];
  ineligibleReasons: string[];
  saved: boolean;
  applied: boolean;
}

export interface StudentScholarshipDetail {
  id: number;
  title: string;
  description: string | null;
  providerName: string;
  organizationType: string;
  providerWebsite: string | null;
  tuitionSubsidy: number | null;
  monthlyAllowance: number | null;
  bookAllowance: number | null;
  enforceMinGwa: boolean;
  minGwa: number | null;
  maxHouseholdIncome: number | null;
  slotsAvailable: number | null;
  slotsLeft: number;
  applicationStart: string | null;
  applicationEnd: string | null;
  yearLevel: string;
  residencyType: string;
  targetCourses: string[];
  prioritySectors: string[];
  requirements: Array<{
    id: number;
    docCode: string;
    label: string;
    isCustom: boolean;
    sortOrder: number;
  }>;
  essayPrompts: Array<{
    id: number;
    prompt: string;
    maxWords: number;
    sortOrder: number;
  }>;
  eligible: boolean;
  matchScore: number;
  matchReasons: string[];
  ineligibleReasons: string[];
  saved: boolean;
  applied: boolean;
}

export interface StudentProfileSummary {
  fullName: string;
  gpa: number | null;
  school: string | null;
  course: string | null;
  yearLevel: string | null;
}

const STUDENT_SCHOLARSHIPS_ENDPOINT = '/student/scholarships';
const STUDENT_PROFILE_ENDPOINT = '/student/profile';
const PROVIDER_SCHOLARSHIPS_ENDPOINT = '/provider/scholarships';

/** API calls for student scholarship discovery, details, bookmarks, and profile summary. */
export const studentScholarshipApi = {
  browseScholarships: () =>
    apiClient.get<StudentScholarshipSummary[]>(STUDENT_SCHOLARSHIPS_ENDPOINT),
  listSavedScholarships: () =>
    apiClient.get<StudentScholarshipSummary[]>(
      `${STUDENT_SCHOLARSHIPS_ENDPOINT}/saved`
    ),
  getScholarshipDetails: (id: number) =>
    apiClient.get<StudentScholarshipDetail>(
      `${STUDENT_SCHOLARSHIPS_ENDPOINT}/${id}`
    ),
  saveScholarship: (id: number) =>
    apiClient.post<void>(`${STUDENT_SCHOLARSHIPS_ENDPOINT}/${id}/save`),
  unsaveScholarship: (id: number) =>
    apiClient.delete<void>(`${STUDENT_SCHOLARSHIPS_ENDPOINT}/${id}/save`),
  getMyProfileSummary: () =>
    apiClient.get<StudentProfileSummary>(`${STUDENT_PROFILE_ENDPOINT}/me`),
  ...studentApplicationApi,
};

/** API calls for provider scholarship CRUD, KPIs, status changes, and duplication. */
export const providerScholarshipApi = {
  getKpis: () =>
    apiClient.get<ProviderScholarshipKpi>(
      `${PROVIDER_SCHOLARSHIPS_ENDPOINT}/kpis`
    ),
  listScholarships: () =>
    apiClient.get<ProviderScholarshipSummary[]>(PROVIDER_SCHOLARSHIPS_ENDPOINT),
  getScholarship: (id: number) =>
    apiClient.get<ScholarshipResponse>(
      `${PROVIDER_SCHOLARSHIPS_ENDPOINT}/${id}`
    ),
  createScholarship: (payload: CreateScholarshipPayload) =>
    apiClient.post<ScholarshipResponse>(
      PROVIDER_SCHOLARSHIPS_ENDPOINT,
      payload
    ),
  updateScholarship: (id: number, payload: CreateScholarshipPayload) =>
    apiClient.put<ScholarshipResponse>(
      `${PROVIDER_SCHOLARSHIPS_ENDPOINT}/${id}`,
      payload
    ),
  updateStatus: (id: number, status: 'PUBLISHED' | 'CLOSED' | 'ARCHIVED') =>
    apiClient.patch<ProviderScholarshipSummary>(
      `${PROVIDER_SCHOLARSHIPS_ENDPOINT}/${id}/status`,
      { status }
    ),
  duplicateScholarship: (id: number) =>
    apiClient.post<ProviderScholarshipSummary>(
      `${PROVIDER_SCHOLARSHIPS_ENDPOINT}/${id}/duplicate`
    ),
  deleteScholarship: (id: number) =>
    apiClient.delete<void>(`${PROVIDER_SCHOLARSHIPS_ENDPOINT}/${id}`),
};
