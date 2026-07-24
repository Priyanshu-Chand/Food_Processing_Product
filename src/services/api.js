import { clearAuthToken, getAuthToken } from '../lib/adminAuth';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api';

export async function apiRequest(path, options = {}) {
  const { auth = false, ...fetchOptions } = options;
  const token = auth ? getAuthToken() : null;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...fetchOptions,
    headers: {
      ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(fetchOptions.headers ?? {}),
    },
  });
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json') ? await response.json() : null;
  if (!response.ok) {
    if (response.status === 401 && auth) clearAuthToken();
    throw new Error(payload?.error?.message ?? 'Request failed. Please try again.');
  }
  return payload;
}

export const getProducts = () => apiRequest('/products');
export const getDashboard = () => apiRequest('/dashboard', { auth: true });
export const getInventory = () => apiRequest('/inventory', { auth: true });
export const getPackaging = () => apiRequest('/packaging', { auth: true });
export const getAiSamples = () => apiRequest('/ai-samples', { auth: true });
