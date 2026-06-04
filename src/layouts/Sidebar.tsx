import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Settings, X } from 'lucide-react';
import Logo from '../components/ui/Logo';
import { API_BASE_URL } from '../config/constants';
import { ROLE_PORTAL_CONFIG } from '../config/navigation.config';
import {
  adminSettingsApi,
  type AdminProfileData,
} from '../config/api/adminSettings.api';
import {
  providerSettingsApi,
  type ProviderProfileData,
} from '../config/api/providerSettings.api';
import {
  studentSettingsApi,
  type StudentSettingsProfileData,
} from '../config/api/studentSettings.api';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types';

const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const ADMIN_PROFILE_UPDATED_EVENT = 'escholar:admin-profile-updated';
export const PROVIDER_PROFILE_UPDATED_EVENT =
  'escholar:provider-profile-updated';
export const STUDENT_PROFILE_UPDATED_EVENT =
  'escholar:student-profile-updated';

interface SidebarProps {
  role: Role;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/** Role-based navigation sidebar with live profile avatar, settings link, and logout action. */
const Sidebar = ({ role, mobileOpen, onCloseMobile }: SidebarProps) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const config = ROLE_PORTAL_CONFIG[role];
  const [adminProfile, setAdminProfile] = useState<AdminProfileData | null>(null);
  const [providerProfile, setProviderProfile] =
    useState<ProviderProfileData | null>(null);
  const [studentProfile, setStudentProfile] =
    useState<StudentSettingsProfileData | null>(null);
  const [photoVersion, setPhotoVersion] = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        if (role === 'ADMIN') {
          const res = await adminSettingsApi.getProfile();
          if (active && res.data) {
            setAdminProfile(res.data);
            setPhotoFailed(false);
          }
        } else if (role === 'PROVIDER') {
          const res = await providerSettingsApi.getProfile();
          if (active && res.data) {
            setProviderProfile(res.data);
            setPhotoFailed(false);
          }
        } else {
          const res = await studentSettingsApi.getProfile();
          if (active && res.data) {
            setStudentProfile(res.data);
            setPhotoFailed(false);
          }
        }
      } catch {
        // Keep fallback display if profile fetch fails
      }
    };
    void loadProfile();

    const handleAdminUpdated = (event: Event) => {
      const custom = event as CustomEvent<AdminProfileData | undefined>;
      if (custom.detail) {
        setAdminProfile(custom.detail);
        setPhotoFailed(false);
        setPhotoVersion((v) => v + 1);
      } else {
        void loadProfile();
      }
    };

    const handleProviderUpdated = (event: Event) => {
      const custom = event as CustomEvent<ProviderProfileData | undefined>;
      if (custom.detail) {
        setProviderProfile(custom.detail);
        setPhotoFailed(false);
        setPhotoVersion((v) => v + 1);
      } else {
        void loadProfile();
      }
    };

    const handleStudentUpdated = (event: Event) => {
      const custom = event as CustomEvent<
        StudentSettingsProfileData | undefined
      >;
      if (custom.detail) {
        setStudentProfile(custom.detail);
        setPhotoFailed(false);
        setPhotoVersion((v) => v + 1);
      } else {
        void loadProfile();
      }
    };

    if (role === 'ADMIN') {
      window.addEventListener(ADMIN_PROFILE_UPDATED_EVENT, handleAdminUpdated);
      return () => {
        active = false;
        window.removeEventListener(
          ADMIN_PROFILE_UPDATED_EVENT,
          handleAdminUpdated
        );
      };
    }

    if (role === 'PROVIDER') {
      window.addEventListener(
        PROVIDER_PROFILE_UPDATED_EVENT,
        handleProviderUpdated
      );
      return () => {
        active = false;
        window.removeEventListener(
          PROVIDER_PROFILE_UPDATED_EVENT,
          handleProviderUpdated
        );
      };
    }

    window.addEventListener(
      STUDENT_PROFILE_UPDATED_EVENT,
      handleStudentUpdated
    );
    return () => {
      active = false;
      window.removeEventListener(
        STUDENT_PROFILE_UPDATED_EVENT,
        handleStudentUpdated
      );
    };
  }, [role]);

  const handleLogout = async () => {
    await logout();
    onCloseMobile();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-primary text-white shadow-xs'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const adminInitials = (() => {
    const first = adminProfile?.firstName?.trim()[0] ?? '';
    const last = adminProfile?.lastName?.trim()[0] ?? '';
    if (first || last) return `${first}${last}`.toUpperCase();
    const handle =
      adminProfile?.username?.trim() ||
      user?.email?.split('@')[0]?.trim() ||
      '';
    return handle.length >= 2
      ? handle.slice(0, 2).toUpperCase()
      : config.defaultUser.initials;
  })();

  const providerInitials = (() => {
    const words = (providerProfile?.organizationName ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
    if (words.length === 1 && words[0].length >= 2) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return config.defaultUser.initials;
  })();

  const studentInitials = (() => {
    const first = studentProfile?.firstName?.trim()[0] ?? '';
    const last = studentProfile?.lastName?.trim()[0] ?? '';
    if (first || last) return `${first}${last}`.toUpperCase();
    return config.defaultUser.initials;
  })();

  const rawPhotoUrl =
    role === 'ADMIN'
      ? adminProfile?.photoUrl
      : role === 'PROVIDER'
        ? providerProfile?.logoUrl
        : studentProfile?.photoUrl;

  const adminPhotoSrc =
    rawPhotoUrl && !photoFailed
      ? `${rawPhotoUrl.startsWith('/') ? `${API_ORIGIN}${rawPhotoUrl}` : rawPhotoUrl}?v=${photoVersion}`
      : null;

  const displayInitials =
    role === 'ADMIN'
      ? adminInitials
      : role === 'PROVIDER'
        ? providerInitials
        : studentInitials;
  const studentDisplayName = studentProfile
    ? [studentProfile.firstName, studentProfile.lastName]
        .filter((s) => Boolean(s && s.trim()))
        .join(' ')
        .trim()
    : '';
  const displayName =
    role === 'ADMIN'
      ? 'System Admin'
      : role === 'PROVIDER'
        ? providerProfile?.organizationName?.trim() || config.defaultUser.name
        : studentDisplayName || user?.email || config.defaultUser.name;
  const displaySublabel =
    role === 'ADMIN'
      ? adminProfile?.username?.trim()
        ? `@${adminProfile.username.trim()}`
        : user?.email || 'Administrator'
      : role === 'PROVIDER'
        ? providerProfile?.representativeName?.trim() ||
          user?.email ||
          config.defaultUser.sublabel
        : config.defaultUser.sublabel;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-[252px]">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <Logo
            size="normal"
            onClick={() => {
              onCloseMobile();
              navigate(config.homePath);
            }}
          />
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-1.5">
            {config.subtitle}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
        {config.sections.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const hasChildNavItem = config.sections.some((s) =>
                  s.items.some((other) => other.path.startsWith(`${item.path}/`))
                );
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={hasChildNavItem}
                    onClick={onCloseMobile}
                    className={navLinkClass}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer: User Info + Settings + Logout */}
      <div className="p-3.5 border-t border-slate-200 space-y-1.5">
        <div className="flex items-center gap-3 px-2 py-2 mb-1">
          {adminPhotoSrc ? (
            <img
              src={adminPhotoSrc}
              alt={displayName}
              onError={() => setPhotoFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
              {displayInitials}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {displayName}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {displaySublabel}
            </p>
          </div>
        </div>

        <NavLink
          to={config.settingsPath}
          onClick={onCloseMobile}
          className={navLinkClass}
        >
          <Settings size={16} className="shrink-0" />
          <span>Account Settings</span>
        </NavLink>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut size={16} className="shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
