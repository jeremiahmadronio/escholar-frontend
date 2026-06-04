import { apiClient } from './client';

export interface AdminProfileData {
  userId: number;
  email: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  suffix: string | null;
  contactNo: string | null;
  photoUrl: string | null;
  mfaEnabled: boolean;
}

export interface UpdateAdminProfilePayload {
  firstName: string;
  lastName: string;
  suffix?: string;
  username: string;
  contactNo?: string;
}

export interface UpdateMfaPayload {
  enabled: boolean;
}

export interface ChangeAdminPasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const ADMIN_SETTINGS_ENDPOINT = '/admin/settings';

/** API calls for managing the signed-in admin's profile, MFA, password, and photo. */
export const adminSettingsApi = {
  getProfile: () =>
    apiClient.get<AdminProfileData>(`${ADMIN_SETTINGS_ENDPOINT}/profile`),

  updateProfile: (payload: UpdateAdminProfilePayload) =>
    apiClient.put<AdminProfileData>(
      `${ADMIN_SETTINGS_ENDPOINT}/profile`,
      payload
    ),

  updateMfaPreference: (enabled: boolean) =>
    apiClient.patch<AdminProfileData>(`${ADMIN_SETTINGS_ENDPOINT}/mfa`, {
      enabled,
    }),

  changePassword: (payload: ChangeAdminPasswordPayload) =>
    apiClient.patch<void>(`${ADMIN_SETTINGS_ENDPOINT}/password`, payload),

  uploadPhoto: (file: File) => {
    const payload = new FormData();
    payload.append('file', file, file.name);
    return apiClient.postFormData<AdminProfileData>(
      `${ADMIN_SETTINGS_ENDPOINT}/photo`,
      payload
    );
  },
};
