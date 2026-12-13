import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiLock } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import Button from '../components/Button';
import { setAuthToken } from '../lib/adminAuth';
import { apiRequest, API_BASE_URL } from '../lib/api';

export default function Login({ adminOnly = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname;
  const [formState, setFormState] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState(
    new URLSearchParams(location.search).get('error') === 'google'
      ? 'Google login was cancelled or failed.'
      : '',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setError('');

      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(formState),
      });

      if (adminOnly && response.data.user.role !== 'admin') {
        throw new Error('This account is not authorized for the admin panel.');
      }

      setAuthToken(response.data.token);
      navigate(redirectTo || (response.data.user.role === 'admin' ? '/admin/dashboard' : '/dashboard'), { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-5 py-10 text-ink">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center">
        <section className="glass-card w-full p-6">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-primary text-2xl text-white shadow-lg shadow-primary/20">
            <FiLock />
          </div>
          <p className="subtle-label mt-6">HimShakti {adminOnly ? 'Admin' : 'Secure'} Access</p>
          <h1 className="mt-2 font-display text-4xl text-primary">{adminOnly ? 'Admin login' : 'Login'}</h1>
          <p className="mt-3 text-sm leading-6 text-ink/70">
            {adminOnly ? 'Use the owner administrator credentials to access order fulfilment and management tools.' : 'Sign in to access dashboard, inventory, packaging, and growth tools.'}
          </p>

          {error ? (
            <div className="mt-5 rounded-[22px] border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-primary">{adminOnly ? 'Admin ID' : 'Email'}</span>
              <input
                autoComplete={adminOnly ? 'username' : 'email'}
                className="auth-input w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm text-ink placeholder:text-ink/50 outline-none transition focus:border-primary/25 focus:bg-white"
                onChange={(event) => setFormState((current) => ({ ...current, email: event.target.value }))}
                required
                type={adminOnly ? 'text' : 'email'}
                value={formState.email}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-primary">Password</span>
              <input
                autoComplete="current-password"
                className="auth-input w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm text-ink placeholder:text-ink/50 outline-none transition focus:border-primary/25 focus:bg-white"
                onChange={(event) => setFormState((current) => ({ ...current, password: event.target.value }))}
                required
                type="password"
                value={formState.password}
              />
            </label>
            <Button className="w-full" disabled={isSubmitting} type="submit" variant="accent">
              {isSubmitting ? 'Checking...' : 'Login'}
            </Button>
          </form>

          <div className="mt-4 grid gap-3">
            {!adminOnly ? <>
            <Button
              className="w-full"
              onClick={() => {
                window.location.assign(`${API_BASE_URL}/auth/google`);
              }}
              variant="secondary"
            >
              <FcGoogle className="text-xl" />
              Continue with Google
            </Button>
            <p className="text-center text-sm text-ink/65">
              New to HimShakti?{' '}
              <Link className="font-semibold text-primary" to="/register">
                Create an account
              </Link>
            </p>
            </> : null}
          </div>
        </section>
      </div>
    </div>
  );
}
