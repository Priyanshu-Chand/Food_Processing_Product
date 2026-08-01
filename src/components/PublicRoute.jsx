import { Navigate } from 'react-router-dom';
import Loader from './Loader';
import useAuth from '../hooks/useAuth';

export default function PublicRoute({ children }) {
  const { status, user } = useAuth();
  if (status === 'checking') return <div className="grid min-h-screen place-items-center"><Loader message="Checking access..." /></div>;
  return status === 'authenticated' ? <Navigate replace to={user?.role === 'admin' ? '/admin/dashboard' : '/dashboard'} /> : children;
}
