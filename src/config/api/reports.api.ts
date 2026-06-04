import { apiClient } from './client';

export interface AdminReportKpis {
  newUsers: number;
  newStudents: number;
  newProviders: number;
  totalActiveUsers: number;
}

export interface UserGrowthTrendPoint {
  key: string;
  label: string;
  students: number;
  providers: number;
  total: number;
}

export interface AdminReportsOverview {
  startDate: string;
  endDate: string;
  granularity: 'DAILY' | 'MONTHLY';
  rangeLabel: string;
  kpis: AdminReportKpis;
  userGrowthTrend: UserGrowthTrendPoint[];
}

const ADMIN_REPORTS_ENDPOINT = '/admin/reports';

/** API calls for admin registration and user growth reports. */
export const reportsApi = {
  getOverview: (params?: { startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams();
    if (params?.startDate) {
      query.set('startDate', params.startDate);
    }
    if (params?.endDate) {
      query.set('endDate', params.endDate);
    }
    const qs = query.toString();
    return apiClient.get<AdminReportsOverview>(
      `${ADMIN_REPORTS_ENDPOINT}/overview${qs ? `?${qs}` : ''}`
    );
  },
};
