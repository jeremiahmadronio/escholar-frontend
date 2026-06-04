import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../../config/constants';
import { useAuth } from '../../hooks/useAuth';
import {
  studentSettingsApi,
  type StudentSettingsProfileData,
} from '../../config/api/studentSettings.api';
import { STUDENT_PROFILE_UPDATED_EVENT } from '../../layouts/Sidebar';

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const inputClass =
  'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60';

const YEAR_LEVEL_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
] as const;

const getInitials = (
  firstName: string,
  lastName: string,
  email?: string
) => {
  const first = firstName.trim()[0] ?? '';
  const last = lastName.trim()[0] ?? '';
  if (first || last) {
    return `${first}${last}`.toUpperCase();
  }
  const handle = (email ?? '').split('@')[0]?.trim() || '';
  return handle.length >= 2 ? handle.slice(0, 2).toUpperCase() : 'ST';
};

/** Student account settings page for updating personal/academic info, photo, and password. */
const StudentSettingsPage = () => {
  const { user } = useAuth();
  const [savedProfile, setSavedProfile] =
    useState<StudentSettingsProfileData | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const [firstName, setFirstName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState('');
  const [suffix, setSuffix] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [school, setSchool] = useState('');
  const [course, setCourse] = useState('');
  const [yearLevel, setYearLevel] = useState('');
  const [gpa, setGpa] = useState('');
  const [photoVersion, setPhotoVersion] = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const applyProfileData = useCallback((data: StudentSettingsProfileData) => {
    setSavedProfile(data);
    setFirstName(data.firstName ?? '');
    setMiddleName(data.middleName ?? '');
    setLastName(data.lastName ?? '');
    setSuffix(data.suffix ?? '');
    setContactNo(data.contactNo ?? '');
    setSchool(data.school ?? '');
    setCourse(data.course ?? '');
    setYearLevel(data.yearLevel ?? '');
    setGpa(
      data.gpa !== null && data.gpa !== undefined ? String(data.gpa) : ''
    );
    setPhotoFailed(false);
  }, []);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setIsLoadingProfile(true);
      try {
        const res = await studentSettingsApi.getProfile();
        if (active && res.data) {
          applyProfileData(res.data);
        }
      } catch (err) {
        if (active) {
          setNotice({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Unable to load student profile.',
          });
        }
      } finally {
        if (active) setIsLoadingProfile(false);
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, [applyProfileData]);

  const savedGpaStr =
    savedProfile?.gpa !== null && savedProfile?.gpa !== undefined
      ? String(savedProfile.gpa)
      : '';

  const isProfileDirty =
    firstName.trim() !== (savedProfile?.firstName ?? '') ||
    middleName.trim() !== (savedProfile?.middleName ?? '') ||
    lastName.trim() !== (savedProfile?.lastName ?? '') ||
    suffix.trim() !== (savedProfile?.suffix ?? '') ||
    contactNo.trim() !== (savedProfile?.contactNo ?? '') ||
    school.trim() !== (savedProfile?.school ?? '') ||
    course.trim() !== (savedProfile?.course ?? '') ||
    yearLevel.trim() !== (savedProfile?.yearLevel ?? '') ||
    gpa.trim() !== savedGpaStr;

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setNotice(null);
    setIsUploadingPhoto(true);
    try {
      const res = await studentSettingsApi.uploadPhoto(file);
      if (res.data) {
        applyProfileData(res.data);
        setPhotoVersion((v) => v + 1);
        window.dispatchEvent(
          new CustomEvent(STUDENT_PROFILE_UPDATED_EVENT, { detail: res.data })
        );
      }
      setNotice({
        type: 'success',
        message: 'Profile photo updated.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to upload profile photo.',
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isProfileDirty) return;

    if (!firstName.trim() || !lastName.trim()) {
      setNotice({
        type: 'error',
        message: 'First name and last name are required.',
      });
      return;
    }

    let parsedGpa: number | undefined;
    if (gpa.trim()) {
      const num = Number(gpa.trim());
      if (Number.isNaN(num) || num < 1 || num > 5) {
        setNotice({
          type: 'error',
          message: 'GWA must be between 1.00 and 5.00.',
        });
        return;
      }
      parsedGpa = num;
    }

    setNotice(null);
    setIsSavingProfile(true);
    try {
      const res = await studentSettingsApi.updateProfile({
        firstName: firstName.trim(),
        middleName: middleName.trim() || undefined,
        lastName: lastName.trim(),
        suffix: suffix.trim() || undefined,
        contactNo: contactNo.trim() || undefined,
        school: school.trim() || undefined,
        course: course.trim() || undefined,
        yearLevel: yearLevel.trim() || undefined,
        gpa: parsedGpa,
      });
      if (res.data) {
        applyProfileData(res.data);
        window.dispatchEvent(
          new CustomEvent(STUDENT_PROFILE_UPDATED_EVENT, { detail: res.data })
        );
      }
      setNotice({
        type: 'success',
        message: 'Student profile updated successfully.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to update student profile.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setNotice({
        type: 'error',
        message: 'Please fill in all password fields.',
      });
      return;
    }
    if (newPassword.length < 8) {
      setNotice({
        type: 'error',
        message: 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setNotice({
        type: 'error',
        message: 'New password and confirmation do not match.',
      });
      return;
    }

    setNotice(null);
    setIsUpdatingPassword(true);
    try {
      await studentSettingsApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice({
        type: 'success',
        message: 'Password updated successfully.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to update password.',
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const accountEmail = savedProfile?.email ?? user?.email ?? '';
  const fullName = [
    firstName.trim(),
    middleName.trim(),
    lastName.trim(),
    suffix.trim(),
  ]
    .filter(Boolean)
    .join(' ');
  const initials = getInitials(firstName, lastName, accountEmail);
  const photoSrc =
    savedProfile?.photoUrl && !photoFailed
      ? `${savedProfile.photoUrl.startsWith('/') ? `${API_ORIGIN}${savedProfile.photoUrl}` : savedProfile.photoUrl}?v=${photoVersion}`
      : null;

  const renderPasswordField = (
    id: 'current' | 'next' | 'confirm',
    label: string,
    value: string,
    onChange: (value: string) => void
  ) => (
    <div>
      <label
        htmlFor={`password-${id}`}
        className="mb-2 block text-sm font-semibold text-slate-800"
      >
        {label}
        <span className="ml-1 text-rose-600" aria-hidden="true">
          *
        </span>
      </label>
      <div className="relative">
        <input
          id={`password-${id}`}
          type={showPasswords[id] ? 'text' : 'password'}
          required
          disabled={isUpdatingPassword}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClass} pr-11`}
        />
        <button
          type="button"
          onClick={() =>
            setShowPasswords((current) => ({
              ...current,
              [id]: !current[id],
            }))
          }
          aria-label={showPasswords[id] ? `Hide ${label}` : `Show ${label}`}
          className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-slate-500 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {showPasswords[id] ? (
            <EyeOff size={17} aria-hidden="true" />
          ) : (
            <Eye size={17} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {notice && (
        <div
          role="status"
          className={`fixed left-1/2 top-5 z-[80] flex w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 items-center gap-3 rounded-xl border px-5 py-3.5 text-sm font-semibold shadow-xl ${
            notice.type === 'error'
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          {notice.type === 'error' ? (
            <AlertCircle size={18} className="shrink-0 text-red-600" />
          ) : (
            <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          )}
          <span className="flex-1">{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-7">
        {/* Student Profile */}
        <form
          onSubmit={(e) => void handleProfileSubmit(e)}
          className="space-y-6 pb-7"
        >
          <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
            <div className="relative h-16 w-16 shrink-0">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={fullName || 'Student Applicant'}
                  onError={() => setPhotoFailed(true)}
                  className="h-16 w-16 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-lg font-bold text-white">
                  {initials}
                </div>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void handlePhotoChange(e)}
              />
              <button
                type="button"
                disabled={isUploadingPhoto || isLoadingProfile}
                onClick={() => photoInputRef.current?.click()}
                aria-label="Upload profile photo"
                title="Change profile photo"
                className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-white text-primary shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUploadingPhoto ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : (
                  <Camera size={13} aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-slate-900">
                {fullName || 'Student Applicant'}
              </h2>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                Student Applicant
              </p>
              <p className="mt-0.5 break-all text-sm text-slate-500">
                {accountEmail}
              </p>
            </div>
          </div>

          <section aria-labelledby="student-profile-heading">
            <h3
              id="student-profile-heading"
              className="text-lg font-bold text-slate-900"
            >
              Student Profile
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Update your personal information and academic background.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label
                  htmlFor="student-first-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  First Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="student-first-name"
                  type="text"
                  required
                  disabled={isLoadingProfile || isSavingProfile}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="student-middle-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Middle Name
                </label>
                <input
                  id="student-middle-name"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="student-last-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Last Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="student-last-name"
                  type="text"
                  required
                  disabled={isLoadingProfile || isSavingProfile}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="student-suffix"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Suffix
                </label>
                <input
                  id="student-suffix"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value)}
                  placeholder="Jr., III"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="student-contact-no"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Contact Number
                </label>
                <input
                  id="student-contact-no"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={contactNo}
                  onChange={(e) => setContactNo(e.target.value)}
                  placeholder="09XXXXXXXXX"
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="student-school"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Enrolled School / University
                </label>
                <input
                  id="student-school"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="student-course"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Course / Program
                </label>
                <input
                  id="student-course"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="student-year-level"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    Year Level
                  </label>
                  <select
                    id="student-year-level"
                    disabled={isLoadingProfile || isSavingProfile}
                    value={yearLevel}
                    onChange={(e) => setYearLevel(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select year</option>
                    {YEAR_LEVEL_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="student-gpa"
                    className="mb-1.5 block text-sm font-semibold text-slate-800"
                  >
                    GWA
                  </label>
                  <input
                    id="student-gpa"
                    type="number"
                    step="0.01"
                    min="1.00"
                    max="5.00"
                    disabled={isLoadingProfile || isSavingProfile}
                    value={gpa}
                    onChange={(e) => setGpa(e.target.value)}
                    placeholder="1.50"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={
                  !isProfileDirty || isLoadingProfile || isSavingProfile
                }
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
              >
                {isSavingProfile && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                {isSavingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </section>
        </form>

        {/* Change Password */}
        <form
          onSubmit={(e) => void handlePasswordSubmit(e)}
          className="pt-7"
          aria-labelledby="student-password-heading"
        >
          <h3
            id="student-password-heading"
            className="text-lg font-bold text-slate-900"
          >
            Change Password
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Update your account password using your current credentials.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {renderPasswordField(
              'current',
              'Current Password',
              currentPassword,
              setCurrentPassword
            )}
            {renderPasswordField(
              'next',
              'New Password',
              newPassword,
              setNewPassword
            )}
            {renderPasswordField(
              'confirm',
              'Confirm New Password',
              confirmPassword,
              setConfirmPassword
            )}
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isUpdatingPassword && (
                <LoaderCircle size={15} className="animate-spin" />
              )}
              {isUpdatingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentSettingsPage;
