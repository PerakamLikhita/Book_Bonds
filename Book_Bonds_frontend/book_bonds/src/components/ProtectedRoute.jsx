import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function FullPageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-parchment text-stone">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-sand border-t-pine" />
      <p className="text-sm font-medium">Loading BookBonds...</p>
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (isAuthenticated) return <Navigate to="/home" replace />;
  return children;
}

export function RootRedirect() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  return <Navigate to={isAuthenticated ? '/home' : '/login'} replace />;
}
