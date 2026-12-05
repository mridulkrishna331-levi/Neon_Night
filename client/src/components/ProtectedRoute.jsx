import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
          Checking your Neon Nights session...
        </div>
      </div>
    );
  }

  if (!user) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/auth/login?redirect=${returnTo}`} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="container page-section">
        <div className="alert alert-error">
          Access denied: Admin privileges are required to open the Admin Studio.
        </div>
      </div>
    );
  }

  return children;
}
