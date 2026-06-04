/** Supported provider organization categories for forms and filters. */
export const ORGANIZATION_TYPES = [
  { value: 'NATIONAL_AGENCY', label: 'National agency' },
  { value: 'LGU', label: 'Local government unit' },
  { value: 'SUC_LUC', label: 'State or local university/college' },
  { value: 'SCHOOL', label: 'School' },
  { value: 'GOCC', label: 'GOCC' },
  { value: 'PRIVATE_FOUNDATION', label: 'Private foundation' },
  { value: 'CORP_FOUNDATION', label: 'Corporate foundation' },
  { value: 'NGO', label: 'NGO' },
] as const;

export type OrganizationType = (typeof ORGANIZATION_TYPES)[number]['value'];

export const DOCUMENT_TYPES = [
  { value: 'GOV_CHARTER', label: 'Government charter' },
  { value: 'ORDINANCE', label: 'Ordinance' },
  { value: 'SEC_CERT', label: 'SEC certificate' },
  { value: 'BIR_2303', label: 'BIR 2303' },
  { value: 'SEC_GIS', label: 'SEC GIS' },
  { value: 'AUTH_LETTER', label: 'Authorization letter' },
  { value: 'REP_ID', label: 'Representative ID' },
  { value: 'BOARD_RESOLUTION', label: 'Board resolution' },
] as const;

export type ProviderDocumentType = (typeof DOCUMENT_TYPES)[number]['value'];

export interface ProviderForm {
  email: string;
  organizationName: string;
  organizationType: OrganizationType | '';
  parentAgency: string;
  registrationNo: string;
  tin: string;
  street: string;
  barangay: string;
  city: string;
  province: string;
  zipCode: string;
  psgcCode: string;
  website: string;
  description: string;
  representativeName: string;
  designation: string;
  contactPhone: string;
}

export type ProviderFormField = keyof ProviderForm;
export type ProviderFieldErrors = Partial<
  Record<ProviderFormField, string>
>;

export interface ProviderCreatePayload {
  email: string;
  organizationName: string;
  organizationType: OrganizationType;
  parentAgency: string | null;
  registrationNo: string | null;
  tin: string | null;
  street: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  zipCode: string | null;
  psgcCode: string | null;
  website: string | null;
  description: string | null;
  representativeName: string;
  designation: string | null;
  contactPhone: string | null;
}

export interface ProviderDocumentRow {
  id: string;
  docType: ProviderDocumentType | '';
  file: File | null;
  expiresAt: string;
  status: 'pending' | 'uploaded' | 'failed';
  error?: string;
}

export interface CreatedProvider {
  id?: number;
  userId?: number;
}

export interface ProviderSummaryItem {
  userId: number;
  logoUrl: string | null;
  organizationName: string;
  organizationType: OrganizationType;
  representativeName: string;
  email: string;
  programsCount: number;
  createdAt: string;
  accountStatus: string;
}

export interface ProviderDocumentDetail {
  id: number;
  docType: ProviderDocumentType;
  originalFilename: string;
  mimeType: string | null;
  fileSizeBytes: number | null;
  expiresAt: string | null;
  uploadedAt: string;
}

export interface ProviderDetail {
  userId: number;
  email: string;
  organizationName: string;
  organizationType: OrganizationType;
  parentAgency: string | null;
  registrationNo: string | null;
  tin: string | null;
  street: string | null;
  barangay: string | null;
  city: string | null;
  province: string | null;
  zipCode: string | null;
  psgcCode: string | null;
  website: string | null;
  description: string | null;
  representativeName: string;
  designation: string | null;
  contactPhone: string | null;
  logoUrl: string | null;
  accountStatus: string;
  createdAt: string;
  documents: ProviderDocumentDetail[];
}

export type { PageResponse } from '../../../types';

export const EMPTY_PROVIDER_FORM: ProviderForm = {
  email: '',
  organizationName: '',
  organizationType: '',
  parentAgency: '',
  registrationNo: '',
  tin: '',
  street: '',
  barangay: '',
  city: '',
  province: '',
  zipCode: '',
  psgcCode: '',
  website: '',
  description: '',
  representativeName: '',
  designation: '',
  contactPhone: '',
};

export const PROVIDER_FIELD_LIMITS: Record<ProviderFormField, number> = {
  email: 255,
  organizationName: 200,
  organizationType: 0,
  parentAgency: 200,
  registrationNo: 100,
  tin: 30,
  street: 255,
  barangay: 100,
  city: 100,
  province: 100,
  zipCode: 10,
  psgcCode: 20,
  website: 255,
  description: 500,
  representativeName: 150,
  designation: 100,
  contactPhone: 10,
};
