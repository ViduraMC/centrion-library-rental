import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { APP_NAME } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { pluralize } from '../utils/format';
import { useNavigationState } from '../hooks/useNavigationState';
import { AccountMenu } from './AccountMenu';
import { Icon } from './ui/Icon';

export const Layout = () => {
  const { user, isLoading } = useAuth();
  const { cart } = useCart();
  const { pathname } = useLocation();
  const { message } = useNavigationState();
  const copyCount = cart?.items.reduce((sum, { quantity }) => sum + quantity, 0) ?? 0;

  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            <img src="/favicon.svg" alt="" width={28} height={28} />
            <span>{APP_NAME}</span>
          </Link>
          <nav className="main-nav" aria-label="Main">
            <NavLink to="/" end>
              Books
            </NavLink>
            {user && <NavLink to="/orders">My rentals</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin">Library desk</NavLink>}
          </nav>
          <div className="header-actions">
            <NavLink
              to="/cart"
              className="button button-quiet"
              aria-label={`Cart, ${pluralize(copyCount, 'copy', 'copies')}`}
            >
              <Icon name="cart" />
              <span className="cart-label">Cart</span>
              {copyCount > 0 && <span className="cart-count">{copyCount}</span>}
            </NavLink>
            {user && <AccountMenu user={user} />}
            {!user && !isLoading && (
              <>
                <Link to="/login" className="button">
                  Log in
                </Link>
                <Link to="/register" className="button button-primary register-button">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      {/* The key starts every page fresh and plays its short entrance. */}
      <main id="content" key={pathname} className="page" tabIndex={-1}>
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
};
