import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { FiUserPlus } from 'react-icons/fi';
import Button from '../components/Button';
import { getAuthToken, setAuthToken } from '../lib/adminAuth';
import { apiRequest, API_BASE_URL } from '../lib/api';

export default function Register() {
  const navigate = useNavigate();
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (getAuthToken()) {
    return <Navigate replace to="/admin/dashboard" />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setIsSubmitting(true);
      setError('');

      const response = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(formState),
      });

      setAuthToken(response.data.token);
      navigate('/admin/dashboard', { replace: true });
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
            <FiUserPlus />
          </div>
          <p className="subtle-label mt-6">HimShakti Secure Access</p>
          <h1 className="mt-2 font-display text-4xl text-primary">Register</h1>
          <p className="mt-3 text-sm leading-6 text-ink/70">
            Create a protected account for the growth dashboard and operations modules.
          </p>

          {error ? (
            <div className="mt-5 rounded-[22px] border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-primary">Name</span>
              <input
                autoComplete="name"
                className="auth-input w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm text-ink placeholder:text-ink/50 outline-none transition focus:border-primary/25 focus:bg-white"
                onChange={(event) => setFormState((current) => ({ ...current, name: event.target.value }))}
                required
                type="text"
                value={formState.name}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-primary">Email</span>
              <input
                autoComplete="email"
                className="auth-input w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm text-ink placeholder:text-ink/50 outline-none transition focus:border-primary/25 focus:bg-white"
                onChange={(event) => setFormState((current) => ({ ...current, email: event.target.value }))}
                required
                type="email"
                value={formState.email}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-primary">Password</span>
              <input
                autoComplete="new-password"
                className="auth-input w-full rounded-[22px] border border-primary/10 bg-mist px-4 py-3 text-sm text-ink placeholder:text-ink/50 outline-none transition focus:border-primary/25 focus:bg-white"
                minLength={8}
                onChange={(event) => setFormState((current) => ({ ...current, password: event.target.value }))}
                required
                type="password"
                value={formState.password}
              />
            </label>
            <Button className="w-full" disabled={isSubmitting} type="submit" variant="accent">
              {isSubmitting ? 'Creating...' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-4 grid gap-3">
            <Button
              className="w-full"
              onClick={() => {
                window.location.href = `${API_BASE_URL}/auth/google`;
              }}
              variant="secondary"
            >
              Continue with Google
            </Button>
            <p className="text-center text-sm text-ink/65">
              Already have an account?{' '}
              <Link className="font-semibold text-primary" to="/login">
                Login
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
