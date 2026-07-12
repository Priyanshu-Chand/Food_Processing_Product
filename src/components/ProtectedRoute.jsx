import { Navigate, useLocation } from 'react-router-dom';
import { getAuthToken } from '../lib/adminAuth';

export default function ProtectedRoute({ children }) {
  const location = useLocation();

  if (!getAuthToken()) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  return children;
}
