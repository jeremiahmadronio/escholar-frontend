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
  providerSettingsApi,
  type ProviderProfileData,
} from '../../config/api/providerSettings.api';
import { PROVIDER_PROFILE_UPDATED_EVENT } from '../../layouts/Sidebar';

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const inputClass =
  'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60';

const getInitials = (organizationName: string, email?: string) => {
  const words = organizationName.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 2).toUpperCase();
  }
  const handle = (email ?? '').split('@')[0]?.trim() || '';
  return handle.length >= 2 ? handle.slice(0, 2).toUpperCase() : 'PR';
};

/** Provider account settings page for updating organization info, logo, and password. */
const ProviderSettingsPage = () => {
  const { user } = useAuth();
  const [savedProfile, setSavedProfile] = useState<ProviderProfileData | null>(
    null
  );
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const [organizationName, setOrganizationName] = useState('');
  const [representativeName, setRepresentativeName] = useState('');
  const [designation, setDesignation] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [logoVersion, setLogoVersion] = useState(0);
  const [logoFailed, setLogoFailed] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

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

  const applyProfileData = useCallback((data: ProviderProfileData) => {
    setSavedProfile(data);
    setOrganizationName(data.organizationName ?? '');
    setRepresentativeName(data.representativeName ?? '');
    setDesignation(data.designation ?? '');
    setContactPhone(data.contactPhone ?? '');
    setWebsite(data.website ?? '');
    setLogoFailed(false);
  }, []);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setIsLoadingProfile(true);
      try {
        const res = await providerSettingsApi.getProfile();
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
                : 'Unable to load provider profile.',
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
    organizationName.trim() !== (savedProfile?.organizationName ?? '') ||
    representativeName.trim() !== (savedProfile?.representativeName ?? '') ||
    designation.trim() !== (savedProfile?.designation ?? '') ||
    contactPhone.trim() !== (savedProfile?.contactPhone ?? '') ||
    website.trim() !== (savedProfile?.website ?? '');

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setNotice(null);
    setIsUploadingLogo(true);
    try {
      const res = await providerSettingsApi.uploadLogo(file);
      if (res.data) {
        applyProfileData(res.data);
        setLogoVersion((v) => v + 1);
        window.dispatchEvent(
          new CustomEvent(PROVIDER_PROFILE_UPDATED_EVENT, { detail: res.data })
        );
      }
      setNotice({
        type: 'success',
        message: 'Organization logo updated.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to upload organization logo.',
      });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isProfileDirty) return;

    if (!organizationName.trim()) {
      setNotice({
        type: 'error',
        message: 'Organization name is required.',
      });
      return;
    }

    if (!representativeName.trim()) {
      setNotice({
        type: 'error',
        message: 'Representative name is required.',
      });
      return;
    }

    setNotice(null);
    setIsSavingProfile(true);
    try {
      const res = await providerSettingsApi.updateProfile({
        organizationName: organizationName.trim(),
        representativeName: representativeName.trim(),
        designation: designation.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        website: website.trim() || undefined,
      });
      if (res.data) {
        applyProfileData(res.data);
        window.dispatchEvent(
          new CustomEvent(PROVIDER_PROFILE_UPDATED_EVENT, { detail: res.data })
        );
      }
      setNotice({
        type: 'success',
        message: 'Provider profile updated successfully.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to update provider profile.',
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
      await providerSettingsApi.changePassword({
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
  const initials = getInitials(organizationName, accountEmail);
  const logoSrc =
    savedProfile?.logoUrl && !logoFailed
      ? `${savedProfile.logoUrl.startsWith('/') ? `${API_ORIGIN}${savedProfile.logoUrl}` : savedProfile.logoUrl}?v=${logoVersion}`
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
        {/* Provider Profile */}
        <form onSubmit={(e) => void handleProfileSubmit(e)} className="space-y-6 pb-7">
          <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
            <div className="relative h-16 w-16 shrink-0">
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt={organizationName || 'Provider Organization'}
                  onError={() => setLogoFailed(true)}
                  className="h-16 w-16 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-lg font-bold text-white">
                  {initials}
                </div>
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void handleLogoChange(e)}
              />
              <button
                type="button"
                disabled={isUploadingLogo || isLoadingProfile}
                onClick={() => logoInputRef.current?.click()}
                aria-label="Upload organization logo"
                title="Change organization logo"
                className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-white text-primary shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUploadingLogo ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : (
                  <Camera size={13} aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-slate-900">
                {organizationName || 'Scholarship Provider'}
              </h2>
              {representativeName.trim() && (
                <p className="mt-0.5 text-sm font-medium text-slate-600">
                  {representativeName.trim()}
                </p>
              )}
              <p className="mt-0.5 break-all text-sm text-slate-500">
                {accountEmail}
              </p>
            </div>
          </div>

          <section aria-labelledby="provider-profile-heading">
            <h3
              id="provider-profile-heading"
              className="text-lg font-bold text-slate-900"
            >
              Organization Profile
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Update your organization details and representative information.
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="provider-org-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Organization Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="provider-org-name"
                  type="text"
                  required
                  disabled={isLoadingProfile || isSavingProfile}
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="provider-rep-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Representative Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="provider-rep-name"
                  type="text"
                  required
                  disabled={isLoadingProfile || isSavingProfile}
                  value={representativeName}
                  onChange={(e) => setRepresentativeName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="provider-designation"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Designation
                </label>
                <input
                  id="provider-designation"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="provider-contact"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Contact Number
                </label>
                <input
                  id="provider-contact"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="provider-website"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Website
                </label>
                <input
                  id="provider-website"
                  type="text"
                  disabled={isLoadingProfile || isSavingProfile}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.org"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={!isProfileDirty || isSavingProfile || isLoadingProfile}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingProfile && (
                  <LoaderCircle size={15} className="animate-spin" />
                )}
                Save Changes
              </button>
            </div>
          </section>
        </form>

        {/* Change Password */}
        <form
          onSubmit={(e) => void handlePasswordSubmit(e)}
          className="space-y-5 pt-7"
        >
          <div>
            <h3 className="text-lg font-bold text-slate-900">Change Password</h3>
            <p className="mt-1 text-sm text-slate-500">
              Update your account password to keep your provider portal secure.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUpdatingPassword && (
                <LoaderCircle size={15} className="animate-spin" />
              )}
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProviderSettingsPage;
