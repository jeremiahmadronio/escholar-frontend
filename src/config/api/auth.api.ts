import type { Role } from '../../types';
import { apiClient } from './client';

export interface AuthResponse {
  mfaRequired: boolean;
  accessToken?: string;
  refreshToken?: string;
  userId?: number;
  email: string;
  role: Role;
  profileCompleted: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterStudentPayload {
  firstName: string;
  lastName: string;
  middleName?: string;
  email: string;
  password: string;
}

export interface MfaVerifyPayload {
  email: string;
  code: string;
}

const AUTH_ENDPOINT = '/auth';

/** API calls for login, student registration, MFA, Google OAuth, and password reset. */
export const authApi = {
  checkEmail: (email: string) =>
    apiClient.get<{ available: boolean }>(
      `${AUTH_ENDPOINT}/check-email?email=${encodeURIComponent(email.trim())}`
    ),

  login: (payload: LoginPayload) =>
    apiClient.post<AuthResponse>(`${AUTH_ENDPOINT}/login`, payload),

  verifyMfa: (payload: MfaVerifyPayload) =>
    apiClient.post<AuthResponse>(`${AUTH_ENDPOINT}/mfa/verify`, payload),

  resendMfa: (email: string) =>
    apiClient.post<void>(`${AUTH_ENDPOINT}/mfa/resend`, { email }),

  registerStudent: (payload: RegisterStudentPayload) =>
    apiClient.post<AuthResponse>(`${AUTH_ENDPOINT}/register`, payload),

  googleAuth: (idToken: string) =>
    apiClient.post<AuthResponse>(`${AUTH_ENDPOINT}/google`, { idToken }),

  forgotPassword: (email: string) =>
    apiClient.post<void>(`${AUTH_ENDPOINT}/forgot-password`, { email }),

  verifyResetCode: (payload: MfaVerifyPayload) =>
    apiClient.post<void>(`${AUTH_ENDPOINT}/forgot-password/verify`, payload),

  resetPassword: (payload: {
    email: string;
    code: string;
    newPassword: string;
  }) => apiClient.post<void>(`${AUTH_ENDPOINT}/forgot-password/reset`, payload),

  getMe: () => apiClient.get<AuthResponse>(`${AUTH_ENDPOINT}/me`),

  logout: (refreshToken?: string | null) =>
    apiClient.post<void>(
      `${AUTH_ENDPOINT}/logout`,
      refreshToken ? { refreshToken } : {}
    ),
};
