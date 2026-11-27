import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Wrap a page with <ProtectedRoute> to require a login.
// Add roles={['librarian', 'admin']} to also require one of those roles.
export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="center-note">Loading your account…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container page-gap">
        <div className="alert alert-error">
          Your account does not have permission to open this page.
        </div>
      </div>
    );
  }

  return children;
}
