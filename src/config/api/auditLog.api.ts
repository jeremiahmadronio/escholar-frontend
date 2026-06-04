import { apiClient } from './client';
import type { PageResponse } from '../../types';

export interface AuditLogSummaryItem {
  id: number;
  performedBy: string;
  performedByEmail: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: number | null;
  remarks: string | null;
  ipAddress: string | null;
  createdAt: string;
}

const AUDIT_LOGS_ENDPOINT = '/admin/audit-logs';

/** API calls for querying and exporting system audit logs. */
export const auditLogApi = {
  getTable: (params: {
    page?: number;
    size?: number;
    search?: string;
    role?: string;
  }) => {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 0));
    query.set('size', String(params.size ?? 6));
    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.role && params.role !== 'all') {
      query.set('role', params.role.toUpperCase());
    }
    return apiClient.get<PageResponse<AuditLogSummaryItem>>(
      `${AUDIT_LOGS_ENDPOINT}/table?${query.toString()}`
    );
  },

  exportCsv: (params: { search?: string; role?: string }) => {
    const query = new URLSearchParams();
    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.role && params.role !== 'all') {
      query.set('role', params.role.toUpperCase());
    }
    const qs = query.toString();
    return apiClient.getBlob(
      `${AUDIT_LOGS_ENDPOINT}/export${qs ? `?${qs}` : ''}`
    );
  },
};
