import { Navigate, Outlet } from 'react-router';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/** Admin pages: only superusers. Everyone else goes back to the dashboard. */
export function RequireAdmin() {
  const { user, profileChecked } = useAuth();
  if (user?.is_admin) return <Outlet />;
  // Older stored sessions lack the flag until the start-up profile refresh finishes.
  if (user && user.is_admin === undefined && !profileChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }
  return <Navigate to="/" replace />;
}
