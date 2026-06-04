import { apiClient } from './client';
import type { UserGrowthTrendPoint } from './reports.api';

export interface DashboardCounts {
  totalProviders: number;
  activeProviders: number;
  totalStudents: number;
  activeStudents: number;
  archivedAccounts: number;
  recentlyDeletedAccounts: number;
}

export interface RecentAccountItem {
  userId: number;
  role: 'PROVIDER' | 'STUDENT';
  name: string;
  email: string;
  avatarUrl: string | null;
  status: string;
  createdAt: string;
}

export interface RecentAuditLogItem {
  id: number;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: number | null;
  remarks: string | null;
  createdAt: string;
}

export interface AdminDashboardOverview {
  counts: DashboardCounts;
  recentAccounts: RecentAccountItem[];
  recentAuditLogs: RecentAuditLogItem[];
  last15DaysTrend: UserGrowthTrendPoint[];
  trendRangeLabel: string;
}

export interface AdminSystemHealth {
  overallStatus: 'HEALTHY' | 'DEGRADED';
  checkedAt: string;
  database: {
    status: 'UP' | 'DOWN';
    latencyMs: number;
    detail: string;
  };
  storage: {
    status: 'UP' | 'DOWN';
    freeSpaceMb: number;
    totalSpaceMb: number;
    detail: string;
  };
  memory: {
    usedMb: number;
    maxMb: number;
    usagePercent: number;
  };
  mailConfigured: boolean;
  uptimeSeconds: number;
}

const ADMIN_DASHBOARD_ENDPOINT = '/admin/dashboard';

/** API calls for admin dashboard overview metrics and system health checks. */
export const adminDashboardApi = {
  getOverview: () =>
    apiClient.get<AdminDashboardOverview>(
      `${ADMIN_DASHBOARD_ENDPOINT}/overview`
    ),

  getHealth: () =>
    apiClient.get<AdminSystemHealth>(`${ADMIN_DASHBOARD_ENDPOINT}/health`),
};
