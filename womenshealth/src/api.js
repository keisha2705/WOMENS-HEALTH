export function resolveApiBaseUrl() {
  const metaEnv = typeof import.meta !== 'undefined' ? import.meta.env : undefined;
  const processEnv = typeof process !== 'undefined' ? process.env : undefined;
  const globalConfig = typeof globalThis !== 'undefined' ? globalThis.__APP_CONFIG__ : undefined;
  const configuredBaseUrl =
    (processEnv?.VITE_API_BASE_URL ||
      processEnv?.REACT_APP_API_BASE_URL ||
      metaEnv?.VITE_API_BASE_URL ||
      metaEnv?.REACT_APP_API_BASE_URL ||
      (typeof window !== 'undefined' && window.__APP_CONFIG__?.API_BASE_URL) ||
      globalConfig?.API_BASE_URL ||
      '').trim();

  if (configuredBaseUrl) {
    return configuredBaseUrl.replace(/\/+$/, '');
  }

  return 'http://localhost:3000';
}

export function apiUrl(path = '/') {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${resolveApiBaseUrl()}${normalizedPath}`;
}

export function apiFetch(path, options = {}) {
  return fetch(apiUrl(path), options);
}
