import { apiClient } from './client';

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

const STUDENT_APPLICATIONS_ENDPOINT = '/student/applications';
const PROVIDER_APPLICATIONS_ENDPOINT = '/provider/applications';

/** API calls for student TOR verification, application submission, tracking, and grant coordination. */
export const studentApplicationApi = {
  getMyApplicationStats: () =>
    apiClient.get<StudentApplicationStats>(
      `${STUDENT_APPLICATIONS_ENDPOINT}/stats`
    ),
  listMyApplications: () =>
    apiClient.get<StudentApplicationSummary[]>(STUDENT_APPLICATIONS_ENDPOINT),
  getMyApplicationDetails: (applicationId: number) =>
    apiClient.get<StudentApplicationDetail>(
      `${STUDENT_APPLICATIONS_ENDPOINT}/${applicationId}`
    ),
  getMyApplicationDocumentBlob: (applicationId: number, documentId: number) =>
    apiClient.getBlob(
      `${STUDENT_APPLICATIONS_ENDPOINT}/${applicationId}/documents/${documentId}`
    ),
  cancelMyApplication: (applicationId: number) =>
    apiClient.patch<void>(
      `${STUDENT_APPLICATIONS_ENDPOINT}/${applicationId}/cancel`
    ),
  submitContactInfo: (
    applicationId: number,
    payload: {
      contactNumber: string;
      preferredChannel?: string;
      notes?: string;
    }
  ) =>
    apiClient.patch<void>(
      `${STUDENT_APPLICATIONS_ENDPOINT}/${applicationId}/contact-info`,
      payload
    ),
  listMessages: (applicationId: number) =>
    apiClient.get<ApplicationMessageItem[]>(
      `${STUDENT_APPLICATIONS_ENDPOINT}/${applicationId}/messages`
    ),
  sendMessage: (applicationId: number, messageText: string) =>
    apiClient.post<ApplicationMessageItem>(
      `${STUDENT_APPLICATIONS_ENDPOINT}/${applicationId}/messages`,
      { messageText }
    ),
  verifyTor: (scholarshipId: number, torFile: File) => {
    const formData = new FormData();
    formData.append('torFile', torFile);
    return apiClient.postFormData<TorVerificationResponse>(
      `${STUDENT_APPLICATIONS_ENDPOINT}/${scholarshipId}/verify-tor`,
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
      `${STUDENT_APPLICATIONS_ENDPOINT}/${scholarshipId}`,
      formData
    );
  },
};

/** API calls for provider applicant review, scholar notices, and grant coordination messages. */
export const providerApplicationApi = {
  getStats: () =>
    apiClient.get<ProviderApplicationStats>(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/stats`
    ),
  listApplications: () =>
    apiClient.get<ProviderApplicationSummary[]>(PROVIDER_APPLICATIONS_ENDPOINT),
  getApplicationDetails: (applicationId: number) =>
    apiClient.get<ProviderApplicationDetail>(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/${applicationId}`
    ),
  getDocumentBlob: (applicationId: number, documentId: number) =>
    apiClient.getBlob(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/${applicationId}/documents/${documentId}`
    ),
  decideApplication: (
    applicationId: number,
    payload: { status: 'APPROVED' | 'REJECTED'; reviewRemarks?: string }
  ) =>
    apiClient.patch<ProviderApplicationSummary>(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/${applicationId}/decision`,
      payload
    ),
  listActiveScholars: () =>
    apiClient.get<ProviderScholarItem[]>(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/scholars`
    ),
  sendScholarNotice: (applicationId: number, message: string) =>
    apiClient.patch<ProviderScholarItem>(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/${applicationId}/scholar-notice`,
      { message }
    ),
  listMessages: (applicationId: number) =>
    apiClient.get<ApplicationMessageItem[]>(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/${applicationId}/messages`
    ),
  sendMessage: (applicationId: number, messageText: string) =>
    apiClient.post<ApplicationMessageItem>(
      `${PROVIDER_APPLICATIONS_ENDPOINT}/${applicationId}/messages`,
      { messageText }
    ),
};
