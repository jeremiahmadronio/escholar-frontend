/** Application display name. */
export const APP_NAME = 'eScholar';

/** Base URL for backend REST API requests. */
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api';

/** LocalStorage keys used for persisting auth session tokens. */
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'escholar_access_token',
  REFRESH_TOKEN: 'escholar_refresh_token',
} as const;
