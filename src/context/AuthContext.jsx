import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api';
import { clearAuthToken, getAuthToken } from '../lib/adminAuth';
import AuthContext from './authStore';

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'checking', user: null });

  const verify = async () => {
    if (!getAuthToken()) {
      setState({ status: 'unauthenticated', user: null });
      return;
    }
    try {
      const response = await apiRequest('/auth/verify', { auth: true });
      setState({ status: 'authenticated', user: response.data.user });
    } catch {
      clearAuthToken();
      setState({ status: 'unauthenticated', user: null });
    }
  };

  useEffect(() => {
    verify();
    const invalidate = () => setState({ status: 'unauthenticated', user: null });
    const refreshAuth = () => verify();
    window.addEventListener('himshakti:auth-invalid', invalidate);
    window.addEventListener('himshakti:auth-changed', refreshAuth);
    return () => {
      window.removeEventListener('himshakti:auth-invalid', invalidate);
      window.removeEventListener('himshakti:auth-changed', refreshAuth);
    };
  }, []);

  const value = useMemo(() => ({ ...state, verify, logout: () => {
    clearAuthToken();
    setState({ status: 'unauthenticated', user: null });
  } }), [state]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
