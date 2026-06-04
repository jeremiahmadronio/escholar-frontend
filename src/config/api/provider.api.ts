import { apiClient } from './client';
import type { AuditLogSummaryItem } from './auditLog.api';
import type {
  ProviderScholarshipSummary,
  ScholarshipResponse,
} from './scholarship.api';
import type { PageResponse } from '../../types';
import type {
  CreatedProvider,
  ProviderCreatePayload,
  ProviderDetail,
  ProviderDocumentRow,
  ProviderSummaryItem,
} from '../../features/admin/providers/provider.types';

const PROVIDERS_ENDPOINT = '/providers';

/** API calls for provider account management, verification documents, scholarships, and activity. */
export const providerApi = {
  create: (provider: ProviderCreatePayload) =>
    apiClient.post<CreatedProvider>(PROVIDERS_ENDPOINT, provider),

  uploadLogo: (providerId: number, logo: File) => {
    const payload = new FormData();
    payload.append('file', logo, logo.name);
    return apiClient.postFormData<CreatedProvider>(
      `${PROVIDERS_ENDPOINT}/${providerId}/logo`,
      payload
    );
  },

  uploadDocument: (providerId: number, document: ProviderDocumentRow) => {
    if (!document.file || !document.docType) {
      throw new Error('A document type and file are required for upload.');
    }

    const payload = new FormData();
    payload.append('docType', document.docType);
    payload.append('file', document.file, document.file.name);
    if (document.expiresAt) {
      payload.append('expiresAt', document.expiresAt);
    }

    return apiClient.postFormData(
      `${PROVIDERS_ENDPOINT}/${providerId}/documents`,
      payload
    );
  },

  deleteDocument: (providerId: number, docId: number) =>
    apiClient.delete(`${PROVIDERS_ENDPOINT}/${providerId}/documents/${docId}`),

  getTable: (params: {
    page?: number;
    size?: number;
    search?: string;
    status?: string;
  }) => {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 0));
    query.set('size', String(params.size ?? 6));
    if (params.search?.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.status && params.status !== 'all') {
      query.set('status', params.status.toUpperCase());
    }
    return apiClient.get<PageResponse<ProviderSummaryItem>>(
      `${PROVIDERS_ENDPOINT}/table?${query.toString()}`
    );
  },

  getById: (providerId: number) =>
    apiClient.get<ProviderDetail>(`${PROVIDERS_ENDPOINT}/${providerId}`),

  update: (providerId: number, provider: ProviderCreatePayload) =>
    apiClient.put<ProviderDetail>(
      `${PROVIDERS_ENDPOINT}/${providerId}`,
      provider
    ),

  downloadDocument: (providerId: number, documentId: number) =>
    apiClient.getBlob(
      `${PROVIDERS_ENDPOINT}/${providerId}/documents/${documentId}/download`
    ),

  lock: (providerId: number, payload?: { lockUntil?: string; remarks?: string }) =>
    apiClient.patch<ProviderDetail>(
      `${PROVIDERS_ENDPOINT}/${providerId}/lock`,
      payload ?? {}
    ),

  archive: (providerId: number) =>
    apiClient.patch(`${PROVIDERS_ENDPOINT}/${providerId}/archive`),

  temporaryDelete: (providerId: number) =>
    apiClient.delete(`${PROVIDERS_ENDPOINT}/${providerId}/temporary`),

  permanentDelete: (providerId: number) =>
    apiClient.delete(`${PROVIDERS_ENDPOINT}/${providerId}/permanent`),

  restore: (providerId: number, remarks?: string) =>
    apiClient.patch<ProviderDetail>(
      `${PROVIDERS_ENDPOINT}/${providerId}/restore`,
      { remarks }
    ),

  getScholarships: (providerId: number) =>
    apiClient.get<ProviderScholarshipSummary[]>(
      `${PROVIDERS_ENDPOINT}/${providerId}/scholarships`
    ),

  getScholarshipDetails: (providerId: number, scholarshipId: number) =>
    apiClient.get<ScholarshipResponse>(
      `${PROVIDERS_ENDPOINT}/${providerId}/scholarships/${scholarshipId}`
    ),

  getActivity: (providerId: number) =>
    apiClient.get<AuditLogSummaryItem[]>(
      `${PROVIDERS_ENDPOINT}/${providerId}/activity`
    ),
};
