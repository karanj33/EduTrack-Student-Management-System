import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Spinner from './Spinner';

/**
 * Guards routes by authentication and role.
 * - Not logged in        -> /login
 * - Wrong role           -> that role's own dashboard
 */
const ProtectedRoute = ({ children, roles }) => {
  const { user, token, loading } = useAuth();

  if (loading) return <Spinner message="Checking your session…" />;
  if (!user || !token) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />;
  }

  return children;
};

export default ProtectedRoute;
