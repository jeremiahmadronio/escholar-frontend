import { apiClient } from './client';

export interface ProviderProfileData {
  userId: number;
  email: string;
  organizationName: string;
  organizationType: string;
  representativeName: string;
  designation: string | null;
  contactPhone: string | null;
  website: string | null;
  logoUrl: string | null;
}

export interface UpdateProviderProfilePayload {
  organizationName: string;
  representativeName: string;
  designation?: string;
  contactPhone?: string;
  website?: string;
}

export interface ChangeProviderPasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const PROVIDER_SETTINGS_ENDPOINT = '/provider/settings';

/** API calls for managing the signed-in provider's profile, logo, and password. */
export const providerSettingsApi = {
  getProfile: () =>
    apiClient.get<ProviderProfileData>(`${PROVIDER_SETTINGS_ENDPOINT}/profile`),
  updateProfile: (payload: UpdateProviderProfilePayload) =>
    apiClient.put<ProviderProfileData>(
      `${PROVIDER_SETTINGS_ENDPOINT}/profile`,
      payload
    ),
  changePassword: (payload: ChangeProviderPasswordPayload) =>
    apiClient.patch<void>(`${PROVIDER_SETTINGS_ENDPOINT}/password`, payload),
  uploadLogo: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.postFormData<ProviderProfileData>(
      `${PROVIDER_SETTINGS_ENDPOINT}/logo`,
      formData
    );
  },
};
