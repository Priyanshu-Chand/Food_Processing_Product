import { clearAdminAuthToken, getAdminAuthToken } from './adminAuth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api';

export async function apiRequest(path, options = {}) {
  const { auth = false, ...fetchOptions } = options;
  const authToken = auth ? getAdminAuthToken() : null;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(authToken ? { Authorization: authToken } : {}),
      ...(fetchOptions.headers ?? {}),
    },
    ...fetchOptions,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearAdminAuthToken();
    }
    throw new Error(payload?.error?.message ?? 'Request failed. Please try again.');
  }

  return payload;
}
