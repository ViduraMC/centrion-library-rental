import { Navigate, Outlet, useLocation } from 'react-router';
import type { User } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { NotFoundPage } from '../pages/NotFoundPage';
import type { NavigationState } from '../hooks/useNavigationState';
import { StatusMessage } from './ui/StatusMessage';

/** Sends guests to the login page and brings them back afterwards. */
export const RequireAuth = ({ role }: { role?: User['role'] }) => {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  if (isLoading) return <StatusMessage isLoading />;
  if (!user) {
    const state: NavigationState = { from: pathname };
    return <Navigate to="/login" replace state={state} />;
  }
  // The server checks the role too. This only keeps other people off pages they cannot use.
  if (role && user.role !== role) return <NotFoundPage />;
  return <Outlet />;
};
