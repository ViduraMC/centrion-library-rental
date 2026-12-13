import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import type { NavigationState } from './Layout';
import { StatusMessage } from './StatusMessage';

/** Sends guests to the login page and brings them back afterwards. */
export const RequireAuth = () => {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  if (isLoading) return <StatusMessage isLoading />;
  if (!user) {
    const state: NavigationState = { from: pathname };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
};
