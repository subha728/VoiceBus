const envBaseUrl = (
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_API_BASE_URL ?? ''
).trim();

const defaultBaseUrl =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
  window.location.port !== '3000'
    ? 'http://localhost:3000'
    : '';

// Configurable Express.js backend base URL (override via VITE_API_BASE_URL)
export const API_BASE_URL = (envBaseUrl || defaultBaseUrl).replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}
