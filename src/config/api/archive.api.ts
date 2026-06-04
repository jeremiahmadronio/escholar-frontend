import { apiClient } from './client';
import type { PageResponse } from '../../types';

export interface ArchiveStats {
  archivedCount: number;
  recentlyDeletedCount: number;
  archivedThisMonthCount: number;
  deletedThisMonthCount: number;
}

export interface ArchiveAccountSummaryItem {
  userId: number;
  role: 'PROVIDER' | 'STUDENT';
  name: string;
  email: string;
  avatarUrl: string | null;
  state: 'ARCHIVED' | 'RECENTLY_DELETED';
  changedAt: string;
  remainingDays: number | null;
}

const ADMIN_ARCHIVE_ENDPOINT = '/admin/archive';

/** API calls for admin archive statistics and paginated archived/deleted accounts. */
export const archiveApi = {
  getStats: () =>
    apiClient.get<ArchiveStats>(`${ADMIN_ARCHIVE_ENDPOINT}/stats`),

  getTable: (params: {
    page?: number;
    size?: number;
    state?: 'ARCHIVED' | 'RECENTLY_DELETED' | 'ALL';
    search?: string;
  }) => {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 0));
    query.set('size', String(params.size ?? 6));
    if (params.state) {
      query.set('state', params.state);
    }
    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    return apiClient.get<PageResponse<ArchiveAccountSummaryItem>>(
      `${ADMIN_ARCHIVE_ENDPOINT}/table?${query.toString()}`
    );
  },
};
