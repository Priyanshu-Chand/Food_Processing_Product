import { useEffect } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { setAuthToken } from '../lib/adminAuth';

export default function GoogleAuthSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || new URLSearchParams(window.location.hash.slice(1)).get('token');

  useEffect(() => {
    if (!token) {
      return;
    }

    setAuthToken(token);
    navigate('/dashboard', { replace: true });
  }, [navigate, token]);

  if (!token) {
    return <Navigate replace to="/login?error=google" />;
  }

  return (
    <div className="grid min-h-screen place-items-center bg-background px-5 text-center text-ink">
      <div className="glass-card p-6">
        <p className="subtle-label">HimShakti Secure Access</p>
        <h1 className="mt-2 font-display text-3xl text-primary">Completing Google login</h1>
      </div>
    </div>
  );
}
