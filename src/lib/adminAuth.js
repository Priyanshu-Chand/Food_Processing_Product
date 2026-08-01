const AUTH_TOKEN_KEY = 'himshakti-auth-token';

export function getAuthToken() {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  window.dispatchEvent(new Event('himshakti:auth-changed'));
}

export function clearAuthToken() {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
  window.dispatchEvent(new Event('himshakti:auth-changed'));
}

export const getAdminAuthToken = getAuthToken;
export const setAdminAuthToken = setAuthToken;
export const clearAdminAuthToken = clearAuthToken;
