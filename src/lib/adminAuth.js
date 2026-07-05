const ADMIN_AUTH_KEY = 'himshakti-admin-auth';

export function createAdminAuthToken(username, password) {
  return `Basic ${window.btoa(`${username}:${password}`)}`;
}

export function getAdminAuthToken() {
  return window.localStorage.getItem(ADMIN_AUTH_KEY);
}

export function setAdminAuthToken(token) {
  window.localStorage.setItem(ADMIN_AUTH_KEY, token);
}

export function clearAdminAuthToken() {
  window.localStorage.removeItem(ADMIN_AUTH_KEY);
}
