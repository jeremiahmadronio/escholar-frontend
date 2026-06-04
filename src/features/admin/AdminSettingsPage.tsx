import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, CheckCircle2, AlertCircle, Eye, EyeOff, LoaderCircle, X } from 'lucide-react';
import { API_BASE_URL } from '../../config/constants';
import { useAuth } from '../../hooks/useAuth';
import {
  adminSettingsApi,
  type AdminProfileData,
} from '../../config/api/adminSettings.api';
import { ADMIN_PROFILE_UPDATED_EVENT } from '../../layouts/Sidebar';

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const inputClass =
  'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60';

const getInitials = (
  firstName: string,
  lastName: string,
  username: string,
  email?: string
) => {
  const first = firstName.trim()[0] ?? '';
  const last = lastName.trim()[0] ?? '';
  if (first || last) {
    return `${first}${last}`.toUpperCase();
  }
  const handle = username.trim() || (email ?? '').split('@')[0]?.trim() || '';
  if (handle.length >= 2) {
    return handle.slice(0, 2).toUpperCase();
  }
  return 'AD';
};

/** Admin account settings page for updating profile details, photo, MFA, and password. */
const AdminSettingsPage = () => {
  const { user } = useAuth();
  const [savedProfile, setSavedProfile] = useState<AdminProfileData | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [suffix, setSuffix] = useState('');
  const [username, setUsername] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [photoVersion, setPhotoVersion] = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [isSavingMfa, setIsSavingMfa] = useState(false);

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

  const applyProfileData = useCallback((data: AdminProfileData) => {
    setSavedProfile(data);
    setFirstName(data.firstName ?? '');
    setLastName(data.lastName ?? '');
    setSuffix(data.suffix ?? '');
    setUsername(data.username ?? '');
    setContactNumber(data.contactNo ?? '');
    setMfaEnabled(data.mfaEnabled);
    setPhotoFailed(false);
  }, []);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setIsLoadingProfile(true);
      try {
        const res = await adminSettingsApi.getProfile();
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
                : 'Unable to load administrator profile.',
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

  const isProfileDirty =
    firstName.trim() !== (savedProfile?.firstName ?? '') ||
    lastName.trim() !== (savedProfile?.lastName ?? '') ||
    suffix.trim() !== (savedProfile?.suffix ?? '') ||
    username.trim() !== (savedProfile?.username ?? '') ||
    contactNumber.trim() !== (savedProfile?.contactNo ?? '');

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isProfileDirty) return;

    setNotice(null);
    setIsSavingProfile(true);
    try {
      const res = await adminSettingsApi.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        suffix: suffix.trim() || undefined,
        username: username.trim(),
        contactNo: contactNumber.trim() || undefined,
      });
      if (res.data) {
        applyProfileData(res.data);
        window.dispatchEvent(
          new CustomEvent(ADMIN_PROFILE_UPDATED_EVENT, { detail: res.data })
        );
      }
      setNotice({
        type: 'success',
        message: 'Administrator profile updated successfully.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const accountEmail = savedProfile?.email ?? user?.email ?? '';

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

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
      await adminSettingsApi.changePassword({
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

  const handleToggleMfa = async () => {
    if (isSavingMfa) return;
    const nextEnabled = !mfaEnabled;
    setNotice(null);
    setIsSavingMfa(true);
    try {
      const res = await adminSettingsApi.updateMfaPreference(nextEnabled);
      if (res.data) {
        applyProfileData(res.data);
      } else {
        setMfaEnabled(nextEnabled);
      }
      setNotice({
        type: 'success',
        message: nextEnabled
          ? 'Email two-factor authentication enabled.'
          : 'Email two-factor authentication disabled.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to update two-factor authentication setting.',
      });
    } finally {
      setIsSavingMfa(false);
    }
  };

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setNotice(null);
    setIsUploadingPhoto(true);
    try {
      const res = await adminSettingsApi.uploadPhoto(file);
      if (res.data) {
        applyProfileData(res.data);
        window.dispatchEvent(
          new CustomEvent(ADMIN_PROFILE_UPDATED_EVENT, { detail: res.data })
        );
      }
      setPhotoVersion((v) => v + 1);
      setNotice({
        type: 'success',
        message: 'Profile photo updated.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to upload profile photo.',
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const fullName = [firstName.trim(), lastName.trim(), suffix.trim()]
    .filter(Boolean)
    .join(' ');
  const initials = getInitials(firstName, lastName, username, accountEmail);
  const photoSrc =
    savedProfile?.photoUrl && !photoFailed
      ? `${savedProfile.photoUrl.startsWith('/') ? `${API_ORIGIN}${savedProfile.photoUrl}` : savedProfile.photoUrl}?v=${photoVersion}`
      : null;

  const renderField = ({
    id,
    label,
    value,
    onChange,
    placeholder,
    required = false,
    type = 'text',
    readOnly = false,
  }: {
    id: string;
    label: string;
    value: string;
    onChange?: (value: string) => void;
    placeholder?: string;
    required?: boolean;
    type?: string;
    readOnly?: boolean;
  }) => (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-800"
      >
        {label}
        {required ? (
          <span className="ml-1 text-rose-600" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ml-1.5 text-xs font-normal text-slate-400">
            (optional)
          </span>
        )}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        readOnly={readOnly}
        disabled={isLoadingProfile || isSavingProfile}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange?.(event.target.value)}
        className={`${inputClass} ${readOnly ? 'bg-slate-50 text-slate-500' : ''
          }`}
      />
    </div>
  );

  const renderPasswordField = (
    id: keyof typeof showPasswords,
    label: string,
    value: string,
    onChange: (value: string) => void
  ) => (
    <div className="min-w-0">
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
        {/* Administrator Profile */}
        <form onSubmit={(e) => void handleProfileSubmit(e)} className="space-y-6 pb-7">
          <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
            <div className="relative h-16 w-16 shrink-0">
              {photoSrc ? (
                <img
                  src={photoSrc}
                  alt={fullName || 'Administrator'}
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
                {fullName || 'System Administrator'}
              </h2>
              {username.trim() && (
                <p className="mt-0.5 text-sm font-medium text-slate-600">
                  @{username.trim()}
                </p>
              )}
              <p className="mt-0.5 break-all text-sm text-slate-500">
                {accountEmail}
              </p>
            </div>
          </div>

          <section aria-labelledby="admin-profile-heading">
            <h3
              id="admin-profile-heading"
              className="text-lg font-bold text-slate-900"
            >
              Administrator Profile
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Update your name, username, and contact details.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-3">
              {renderField({
                id: 'admin-first-name',
                label: 'First Name',
                value: firstName,
                onChange: setFirstName,
                placeholder: 'Enter first name',
                required: true,
              })}
              {renderField({
                id: 'admin-last-name',
                label: 'Last Name',
                value: lastName,
                onChange: setLastName,
                placeholder: 'Enter last name',
                required: true,
              })}
              {renderField({
                id: 'admin-suffix',
                label: 'Suffix',
                value: suffix,
                onChange: setSuffix,
                placeholder: 'e.g. Jr., Sr., III',
              })}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-3">
              {renderField({
                id: 'admin-username',
                label: 'Username',
                value: username,
                onChange: setUsername,
                placeholder: 'e.g. rootadmin',
                required: true,
              })}
              {renderField({
                id: 'admin-email',
                label: 'Email Address',
                value: accountEmail,
                type: 'email',
                readOnly: true,
                required: true,
              })}
              {renderField({
                id: 'admin-contact-number',
                label: 'Contact Number',
                value: contactNumber,
                onChange: setContactNumber,
                placeholder: '+63 9XX XXX XXXX',
                type: 'tel',
              })}
            </div>
          </section>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={!isProfileDirty || isSavingProfile || isLoadingProfile}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavingProfile && (
                <LoaderCircle size={16} className="animate-spin" />
              )}
              Save profile changes
            </button>
          </div>
        </form>

        {/* Security: Change Password */}
        <form onSubmit={(e) => void handlePasswordSubmit(e)} className="py-7">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Change Password
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Use at least 8 characters with mixed letters, numbers, and symbols.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-3">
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

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={
                isUpdatingPassword ||
                !currentPassword ||
                !newPassword ||
                !confirmPassword
              }
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUpdatingPassword && (
                <LoaderCircle size={16} className="animate-spin" />
              )}
              Update Password
            </button>
          </div>
        </form>

        {/* Security: Email Two-Factor Authentication */}
        <section className="pt-7">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Email Two-Factor Authentication
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Require a one-time email verification code when signing in.
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Email Verification on Login
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {mfaEnabled
                  ? 'Enabled — a 6-digit code will be sent to your email every sign-in.'
                  : 'Disabled — you can sign in directly without email MFA.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={mfaEnabled}
              disabled={isLoadingProfile || isSavingMfa}
              onClick={() => void handleToggleMfa()}
              className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 ${mfaEnabled ? 'bg-primary' : 'bg-slate-300'
                }`}
            >
              <span
                className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${mfaEnabled ? 'translate-x-7' : 'translate-x-1'
                  }`}
              />
              <span className="sr-only">
                {mfaEnabled
                  ? 'Disable email two-factor authentication'
                  : 'Enable email two-factor authentication'}
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
