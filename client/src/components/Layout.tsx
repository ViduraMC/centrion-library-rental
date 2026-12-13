import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { StatusMessage } from './StatusMessage';

/** Navigation state that pages may pass along when they redirect. */
export interface NavigationState {
  message?: string;
  from?: string;
}

export const Layout = () => {
  const { user, isLoading, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const { message } = (useLocation().state ?? {}) as NavigationState;
  const [error, setError] = useState<string>();
  const itemCount = cart?.items.reduce((sum, { quantity }) => sum + quantity, 0) ?? 0;

  const handleLogout = async () => {
    try {
      await logout();
      setError(undefined);
      await navigate('/');
    } catch (logoutError) {
      setError(getErrorMessage(logoutError));
    }
  };

  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand">
          Library Rentals
        </Link>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Books
          </NavLink>
          <NavLink to="/cart">Cart ({itemCount})</NavLink>
          {user && <NavLink to="/orders">My orders</NavLink>}
          {!user && !isLoading && (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
          {user && (
            <>
              <span className="muted">{user.name}</span>
              <button type="button" onClick={handleLogout}>
                Log out
              </button>
            </>
          )}
        </nav>
      </header>
      <main>
        {message && (
          <p role="status" className="message message-info">
            {message}
          </p>
        )}
        <StatusMessage error={error} />
        <Outlet />
      </main>
    </>
  );
};
