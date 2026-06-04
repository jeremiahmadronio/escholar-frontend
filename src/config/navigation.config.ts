import type { LucideIcon } from 'lucide-react';
import {
  Archive,
  BarChart3,
  Bookmark,
  BookOpen,
  Building2,
  FileText,
  GraduationCap,
  History,
  LayoutDashboard,
  PlusCircle,
  Search,
  Users,
} from 'lucide-react';
import type { Role } from '../types';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export interface RolePortalConfig {
  subtitle: string;
  homePath: string;
  settingsPath: string;
  sections: NavSection[];
  defaultUser: {
    initials: string;
    name: string;
    sublabel: string;
  };
}

/** Sidebar navigation sections, default routes, and labels mapped per user role. */
export const ROLE_PORTAL_CONFIG: Record<Role, RolePortalConfig> = {
  STUDENT: {
    subtitle: 'Student Portal',
    homePath: '/student/dashboard',
    settingsPath: '/student/settings',
    defaultUser: {
      initials: 'FA',
      name: 'Fransee Azucena',
      sublabel: 'Student Applicant',
    },
    sections: [
      {
        title: 'Overview',
        items: [
          {
            label: 'Dashboard',
            path: '/student/dashboard',
            icon: LayoutDashboard,
          },
        ],
      },
      {
        title: 'Scholarship Discovery',
        items: [
          {
            label: 'Browse Scholarships',
            path: '/student/scholarships',
            icon: Search,
          },
          {
            label: 'Saved Scholarships',
            path: '/student/saved',
            icon: Bookmark,
          },
        ],
      },
      {
        title: 'My Scholarships',
        items: [
          {
            label: 'My Applications',
            path: '/student/applications',
            icon: FileText,
          },
        ],
      },
    ],
  },

  PROVIDER: {
    subtitle: 'Provider Portal',
    homePath: '/provider/dashboard',
    settingsPath: '/provider/settings',
    defaultUser: {
      initials: 'DR',
      name: 'Divina Ramos',
      sublabel: 'CHED Region IV-A',
    },
    sections: [
      {
        title: 'Overview',
        items: [
          {
            label: 'Dashboard',
            path: '/provider/dashboard',
            icon: LayoutDashboard,
          },
        ],
      },
      {
        title: 'Program Management',
        items: [
          {
            label: 'My Scholarships',
            path: '/provider/programs',
            icon: BookOpen,
          },
          {
            label: 'Create Scholarship',
            path: '/provider/programs/create',
            icon: PlusCircle,
          },
        ],
      },
      {
        title: 'Scholar Management',
        items: [
          {
            label: 'Applicant Pipeline',
            path: '/provider/applicants',
            icon: FileText,
          },
          {
            label: 'Active Scholars',
            path: '/provider/scholars',
            icon: GraduationCap,
          },
        ],
      },
    ],
  },

  ADMIN: {
    subtitle: 'System Admin',
    homePath: '/admin/dashboard',
    settingsPath: '/admin/settings',
    defaultUser: {
      initials: 'RA',
      name: 'Root Admin',
      sublabel: 'System Administrator',
    },
    sections: [
      {
        title: 'Overview',
        items: [
          {
            label: 'Dashboard',
            path: '/admin/dashboard',
            icon: LayoutDashboard,
          },
        ],
      },
      {
        title: 'Account Management',
        items: [
          {
            label: 'Provider Accounts',
            path: '/admin/providers',
            icon: Building2,
          },
          {
            label: 'Student Accounts',
            path: '/admin/users',
            icon: Users,
          },
          {
            label: 'Archive',
            path: '/admin/archive',
            icon: Archive,
          },
        ],
      },
      {
        title: 'Reports & Audit',
        items: [
          {
            label: 'Reports',
            path: '/admin/reports',
            icon: BarChart3,
          },
          {
            label: 'Audit Trail',
            path: '/admin/audit',
            icon: History,
          },
        ],
      },
    ],
  },
};
