const AUTH_TOKEN_KEY = 'himshakti-auth-token';

export function getAuthToken() {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}

export const getAdminAuthToken = getAuthToken;
export const setAdminAuthToken = setAuthToken;
export const clearAdminAuthToken = clearAuthToken;
