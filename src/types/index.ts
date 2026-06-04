/** Supported platform account roles. */
export type Role = 'ADMIN' | 'PROVIDER' | 'STUDENT';

/** Standard success envelope returned by backend API endpoints. */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  timestamp: string;
}

/** Standard error payload returned when a backend request fails. */
export interface ErrorResponse {
  success: false;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
  timestamp: string;
}

/** Paginated response shape matching Spring Data Page outputs. */
export interface PageResponse<T> {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface LandingScholarship {
  id: number;
  category: string;
  badge: string;
  title: string;
  provider: string;
  tuition: string;
  allowance: string;
  slots: string;
  deadline: string;
  reqGrade: number;
  reqGradeText: string;
  incomeLimit: string;
  description: string;
  courses: string[];
  requirements: string[];
  contactEmail: string;
  contactPhone: string;
}

export interface FaqItem {
  q: string;
  a: string;
}
