import { apiClient } from './client';

export interface StudentSettingsProfileData {
  userId: number;
  email: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  suffix: string | null;
  contactNo: string | null;
  school: string | null;
  course: string | null;
  yearLevel: string | null;
  gpa: number | null;
  photoUrl: string | null;
}

export interface UpdateStudentSettingsProfilePayload {
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  contactNo?: string;
  school?: string;
  course?: string;
  yearLevel?: string;
  gpa?: number;
}

export interface ChangeStudentPasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const STUDENT_SETTINGS_ENDPOINT = '/student/settings';

/** API calls for managing the signed-in student's profile, photo, and password. */
export const studentSettingsApi = {
  getProfile: () =>
    apiClient.get<StudentSettingsProfileData>(
      `${STUDENT_SETTINGS_ENDPOINT}/profile`
    ),

  updateProfile: (payload: UpdateStudentSettingsProfilePayload) =>
    apiClient.put<StudentSettingsProfileData>(
      `${STUDENT_SETTINGS_ENDPOINT}/profile`,
      payload
    ),

  uploadPhoto: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.postFormData<StudentSettingsProfileData>(
      `${STUDENT_SETTINGS_ENDPOINT}/photo`,
      formData
    );
  },

  changePassword: (payload: ChangeStudentPasswordPayload) =>
    apiClient.patch<void>(`${STUDENT_SETTINGS_ENDPOINT}/password`, payload),
};
