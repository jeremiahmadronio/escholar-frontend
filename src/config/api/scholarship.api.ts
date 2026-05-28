import { apiClient } from './client';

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

export interface StudentApplicationSubmitResponse {
  id: number;
  status: string;
  submittedAt: string;
}

export interface StudentApplicationStats {
  totalSubmitted: number;
  underReview: number;
  approved: number;
  rejected: number;
}

export interface StudentApplicationSummary {
  id: number;
  referenceCode: string;
  scholarshipId: number;
  scholarshipTitle: string;
  providerName: string;
  monthlyAllowance: number | null;
  tuitionSubsidy: number | null;
  submittedAt: string | null;
  status: string;
  matchPriority: string;
  gwaCheckStatus: string;
  gwaCheckNotes: string | null;
  reviewRemarks: string | null;
}

export interface StudentApplicationDetail {
  id: number;
  referenceCode: string;
  scholarshipId: number;
  scholarshipTitle: string;
  scholarshipDescription: string | null;
  providerName: string;
  monthlyAllowance: number | null;
  tuitionSubsidy: number | null;
  bookAllowance: number | null;
  applicationEnd: string | null;
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewRemarks: string | null;
  providerNotice: string | null;
  providerNoticeSentAt: string | null;
  scholarContactNumber: string | null;
  scholarContactChannel: string | null;
  scholarContactNotes: string | null;
  scholarContactSubmittedAt: string | null;
  profileContactNo: string | null;
  studentEmail: string | null;
  studentGwa: number | null;
  extractedGwa: number | null;
  extractedName: string | null;
  extractedSchool: string | null;
  extractedCourse: string | null;
  extractedYearLevel: string | null;
  matchPriority: string;
  gwaCheckStatus: string;
  gwaCheckNotes: string | null;
  documents: Array<{
    id: number;
    docCategory: string;
    requirementLabel: string;
    originalFilename: string;
    mimeType: string | null;
    fileSizeBytes: number;
    uploadedAt: string;
  }>;
  essays: Array<{
    id: number;
    prompt: string;
    maxWords: number;
    answerText: string;
    wordCount: number;
  }>;
}

export interface TorVerificationResponse {
  readable: boolean;
  eligibleToSubmit: boolean;
  matchPriority: 'FULL_MATCH' | 'NEEDS_REVIEW' | 'REJECTED';
  statusMessage: string;
  extractedName: string | null;
  extractedGwa: number | null;
  extractedSchool: string | null;
  extractedCourse: string | null;
  extractedYearLevel: string | null;
  mismatchNotes: string[];
}

export const studentScholarshipApi = {
  browseScholarships: () =>
    apiClient.get<StudentScholarshipSummary[]>('/student/scholarships'),
  listSavedScholarships: () =>
    apiClient.get<StudentScholarshipSummary[]>('/student/scholarships/saved'),
  getScholarshipDetails: (id: number) =>
    apiClient.get<StudentScholarshipDetail>(`/student/scholarships/${id}`),
  saveScholarship: (id: number) =>
    apiClient.post<void>(`/student/scholarships/${id}/save`),
  unsaveScholarship: (id: number) =>
    apiClient.delete<void>(`/student/scholarships/${id}/save`),
  getMyProfileSummary: () =>
    apiClient.get<StudentProfileSummary>('/student/profile/me'),
  getMyApplicationStats: () =>
    apiClient.get<StudentApplicationStats>('/student/applications/stats'),
  listMyApplications: () =>
    apiClient.get<StudentApplicationSummary[]>('/student/applications'),
  getMyApplicationDetails: (applicationId: number) =>
    apiClient.get<StudentApplicationDetail>(
      `/student/applications/${applicationId}`
    ),
  getMyApplicationDocumentBlob: (applicationId: number, documentId: number) =>
    apiClient.getBlob(
      `/student/applications/${applicationId}/documents/${documentId}`
    ),
  cancelMyApplication: (applicationId: number) =>
    apiClient.patch<void>(`/student/applications/${applicationId}/cancel`),
  submitContactInfo: (
    applicationId: number,
    payload: {
      contactNumber: string;
      preferredChannel?: string;
      notes?: string;
    }
  ) =>
    apiClient.patch<void>(
      `/student/applications/${applicationId}/contact-info`,
      payload
    ),
  listMessages: (applicationId: number) =>
    apiClient.get<ApplicationMessageItem[]>(
      `/student/applications/${applicationId}/messages`
    ),
  sendMessage: (applicationId: number, messageText: string) =>
    apiClient.post<ApplicationMessageItem>(
      `/student/applications/${applicationId}/messages`,
      { messageText }
    ),
  verifyTor: (scholarshipId: number, torFile: File) => {
    const formData = new FormData();
    formData.append('torFile', torFile);
    return apiClient.postFormData<TorVerificationResponse>(
      `/student/applications/${scholarshipId}/verify-tor`,
      formData
    );
  },
  submitApplication: (
    scholarshipId: number,
    torFile: File,
    filesByRequirementId: Record<number, File>,
    essays: Array<{ promptId: number; answerText: string }>
  ) => {
    const formData = new FormData();
    formData.append('torFile', torFile);
    Object.entries(filesByRequirementId).forEach(([reqId, file]) => {
      formData.append('requirementIds', reqId);
      formData.append('files', file);
    });
    if (essays.length > 0) {
      formData.append('essays', JSON.stringify(essays));
    }
    return apiClient.postFormData<StudentApplicationSubmitResponse>(
      `/student/applications/${scholarshipId}`,
      formData
    );
  },
};

export const providerScholarshipApi = {
  getKpis: () =>
    apiClient.get<ProviderScholarshipKpi>('/provider/scholarships/kpis'),
  listScholarships: () =>
    apiClient.get<ProviderScholarshipSummary[]>('/provider/scholarships'),
  getScholarship: (id: number) =>
    apiClient.get<ScholarshipResponse>(`/provider/scholarships/${id}`),
  createScholarship: (payload: CreateScholarshipPayload) =>
    apiClient.post<ScholarshipResponse>('/provider/scholarships', payload),
  updateScholarship: (id: number, payload: CreateScholarshipPayload) =>
    apiClient.put<ScholarshipResponse>(`/provider/scholarships/${id}`, payload),
  updateStatus: (id: number, status: 'PUBLISHED' | 'CLOSED' | 'ARCHIVED') =>
    apiClient.patch<ProviderScholarshipSummary>(
      `/provider/scholarships/${id}/status`,
      { status }
    ),
  duplicateScholarship: (id: number) =>
    apiClient.post<ProviderScholarshipSummary>(
      `/provider/scholarships/${id}/duplicate`
    ),
  deleteScholarship: (id: number) =>
    apiClient.delete<void>(`/provider/scholarships/${id}`),
};

export interface ProviderApplicationStats {
  totalApplicants: number;
  underReview: number;
  approved: number;
  rejected: number;
}

export interface ProviderApplicationSummary {
  id: number;
  referenceCode: string;
  scholarshipId: number;
  scholarshipTitle: string;
  studentId: number;
  studentName: string;
  studentEmail: string;
  school: string | null;
  course: string | null;
  yearLevel: string | null;
  studentGwa: number | null;
  extractedGwa: number | null;
  submittedAt: string | null;
  status: string;
  matchPriority: string;
  gwaCheckStatus: string;
  gwaCheckNotes: string | null;
}

export interface ProviderApplicationDetail {
  id: number;
  referenceCode: string;
  scholarshipId: number;
  scholarshipTitle: string;
  studentId: number;
  studentName: string;
  studentEmail: string;
  school: string | null;
  course: string | null;
  yearLevel: string | null;
  status: string;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewRemarks: string | null;
  providerNotice: string | null;
  providerNoticeSentAt: string | null;
  scholarContactNumber: string | null;
  scholarContactChannel: string | null;
  scholarContactNotes: string | null;
  scholarContactSubmittedAt: string | null;
  profileContactNo: string | null;
  studentGwa: number | null;
  extractedGwa: number | null;
  extractedName: string | null;
  extractedSchool: string | null;
  extractedCourse: string | null;
  extractedYearLevel: string | null;
  matchPriority: string;
  gwaCheckStatus: string;
  gwaCheckNotes: string | null;
  documents: Array<{
    id: number;
    docCategory: string;
    requirementLabel: string;
    originalFilename: string;
    mimeType: string | null;
    fileSizeBytes: number;
    uploadedAt: string;
  }>;
  essays: Array<{
    id: number;
    prompt: string;
    maxWords: number;
    answerText: string;
    wordCount: number;
  }>;
}

export const providerApplicationApi = {
  getStats: () =>
    apiClient.get<ProviderApplicationStats>('/provider/applications/stats'),
  listApplications: () =>
    apiClient.get<ProviderApplicationSummary[]>('/provider/applications'),
  getApplicationDetails: (applicationId: number) =>
    apiClient.get<ProviderApplicationDetail>(
      `/provider/applications/${applicationId}`
    ),
  getDocumentBlob: (applicationId: number, documentId: number) =>
    apiClient.getBlob(
      `/provider/applications/${applicationId}/documents/${documentId}`
    ),
  decideApplication: (
    applicationId: number,
    payload: { status: 'APPROVED' | 'REJECTED'; reviewRemarks?: string }
  ) =>
    apiClient.patch<ProviderApplicationSummary>(
      `/provider/applications/${applicationId}/decision`,
      payload
    ),
  listActiveScholars: () =>
    apiClient.get<ProviderScholarItem[]>('/provider/applications/scholars'),
  sendScholarNotice: (applicationId: number, message: string) =>
    apiClient.patch<ProviderScholarItem>(
      `/provider/applications/${applicationId}/scholar-notice`,
      { message }
    ),
  listMessages: (applicationId: number) =>
    apiClient.get<ApplicationMessageItem[]>(
      `/provider/applications/${applicationId}/messages`
    ),
  sendMessage: (applicationId: number, messageText: string) =>
    apiClient.post<ApplicationMessageItem>(
      `/provider/applications/${applicationId}/messages`,
      { messageText }
    ),
};

export interface ApplicationMessageItem {
  id: number;
  senderUserId: number;
  senderRole: 'STUDENT' | 'PROVIDER' | string;
  senderName: string;
  senderAvatarUrl: string | null;
  messageText: string;
  createdAt: string;
}

export interface ProviderScholarItem {
  id: number;
  referenceCode: string;
  scholarshipId: number;
  scholarshipTitle: string;
  studentId: number;
  studentName: string;
  studentEmail: string;
  profileContactNo: string | null;
  school: string | null;
  course: string | null;
  yearLevel: string | null;
  monthlyAllowance: number | null;
  tuitionSubsidy: number | null;
  approvedAt: string | null;
  providerNotice: string | null;
  providerNoticeSentAt: string | null;
  scholarContactNumber: string | null;
  scholarContactChannel: string | null;
  scholarContactNotes: string | null;
  scholarContactSubmittedAt: string | null;
}
