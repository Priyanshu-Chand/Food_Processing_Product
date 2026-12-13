import { Navigate, useLocation } from 'react-router-dom';
import Loader from './Loader';
import useAuth from '../hooks/useAuth';

export default function AdminRoute({ children }) {
  const location = useLocation();
  const { status, user } = useAuth();
  if (status === 'checking') return <div className="grid min-h-screen place-items-center"><Loader message="Verifying administrator access..." /></div>;
  if (status !== 'authenticated') return <Navigate replace state={{ from: location }} to="/admin/login" />;
  if (user?.role !== 'admin') return <Navigate replace to="/" />;
  return children;
}
