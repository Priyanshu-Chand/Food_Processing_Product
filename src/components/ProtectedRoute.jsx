import { Navigate, useLocation } from 'react-router-dom';
import Loader from './Loader';
import useAuth from '../hooks/useAuth';

export default function ProtectedRoute({ children, requiredRole }) {
  const location = useLocation();
  const { status, user } = useAuth();

  if (status === 'checking') return <div className="grid min-h-screen place-items-center"><Loader message="Verifying secure access..." /></div>;
  if (status !== 'authenticated') {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }
  if (requiredRole && user?.role !== requiredRole) return <Navigate replace to="/dashboard" />;

  return children;
}
