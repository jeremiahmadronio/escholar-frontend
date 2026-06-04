import { apiClient } from './client';
import type { AuditLogSummaryItem } from './auditLog.api';
import type { StudentApplicationSummary } from './scholarship.api';
import type { PageResponse } from '../../types';

export interface StudentSummaryItem {
  userId: number;
  firstName: string;
  middleName: string | null;
  lastName: string;
  fullName: string;
  email: string;
  photoUrl: string | null;
  loginMethod: 'MANUAL' | 'GOOGLE';
  createdAt: string;
  lastLoginAt: string | null;
  accountStatus: string;
}

export interface StudentDetail {
  userId: number;
  email: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  fullName: string;
  birthdate: string | null;
  contactNo: string | null;
  street: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  zipCode: string | null;
  school: string | null;
  course: string | null;
  yearLevel: string | null;
  gpa: number | null;
  photoUrl: string | null;
  loginMethod: 'MANUAL' | 'GOOGLE';
  accountStatus: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface StudentProfileSetupPayload {
  birthdate: string;
  contactNo: string;
  school: string;
  course: string;
  yearLevel: string;
  city?: string;
  province?: string;
  gpa?: number;
  street?: string;
  barangay?: string;
  zipCode?: string;
  middleName?: string;
}

const ADMIN_STUDENTS_ENDPOINT = '/admin/students';
const STUDENT_PROFILE_ENDPOINT = '/student/profile';

/** API calls for admin student management and student onboarding profile setup. */
export const studentApi = {
  getTable: (params: {
    page?: number;
    size?: number;
    search?: string;
    loginMethod?: string;
  }) => {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 0));
    query.set('size', String(params.size ?? 6));
    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.loginMethod && params.loginMethod !== 'ALL') {
      query.set('loginMethod', params.loginMethod.toUpperCase());
    }
    return apiClient.get<PageResponse<StudentSummaryItem>>(
      `${ADMIN_STUDENTS_ENDPOINT}/table?${query.toString()}`
    );
  },

  getById: (studentId: number) =>
    apiClient.get<StudentDetail>(`${ADMIN_STUDENTS_ENDPOINT}/${studentId}`),

  getScholarships: (studentId: number) =>
    apiClient.get<StudentApplicationSummary[]>(
      `${ADMIN_STUDENTS_ENDPOINT}/${studentId}/scholarships`
    ),

  getActivity: (studentId: number) =>
    apiClient.get<AuditLogSummaryItem[]>(
      `${ADMIN_STUDENTS_ENDPOINT}/${studentId}/activity`
    ),

  lock: (studentId: number, payload?: { lockUntil?: string; remarks?: string }) =>
    apiClient.patch(`${ADMIN_STUDENTS_ENDPOINT}/${studentId}/lock`, payload ?? {}),

  archive: (studentId: number) =>
    apiClient.patch(`${ADMIN_STUDENTS_ENDPOINT}/${studentId}/archive`),

  temporaryDelete: (studentId: number) =>
    apiClient.delete(`${ADMIN_STUDENTS_ENDPOINT}/${studentId}/temporary`),

  permanentDelete: (studentId: number) =>
    apiClient.delete(`${ADMIN_STUDENTS_ENDPOINT}/${studentId}/permanent`),

  restore: (studentId: number) =>
    apiClient.patch(`${ADMIN_STUDENTS_ENDPOINT}/${studentId}/restore`),

  completeSetup: (payload: StudentProfileSetupPayload) =>
    apiClient.put<{ profileCompleted: boolean }>(
      `${STUDENT_PROFILE_ENDPOINT}/setup`,
      payload
    ),
};
