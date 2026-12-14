import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { getErrorMessage } from '../api/client';
import type { User } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Icon } from './ui/Icon';

export const AccountMenu = ({ user }: { user: User }) => {
  const { logout } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = ({ target }: PointerEvent) => {
      if (target instanceof Node && !menuRef.current?.contains(target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  const handleLogout = async () => {
    setIsOpen(false);
    try {
      // Leave first: a page that needs a login would otherwise send the user to the login page.
      await navigate('/');
      await logout();
      showToast('You are logged out');
    } catch (logoutError) {
      showToast(getErrorMessage(logoutError));
    }
  };

  const close = () => setIsOpen(false);
  return (
    <div
      ref={menuRef}
      className="menu"
      onKeyDown={({ key }) => {
        if (key !== 'Escape') return;
        close();
        menuRef.current?.querySelector('button')?.focus();
      }}
      onBlur={({ relatedTarget }) => {
        if (relatedTarget && !menuRef.current?.contains(relatedTarget)) close();
      }}
    >
      <button
        type="button"
        className="button button-quiet"
        aria-expanded={isOpen}
        aria-label={`Account of ${user.name}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Icon name="user" />
        <span className="menu-name">{user.name}</span>
        <Icon name="chevronDown" size={18} />
      </button>
      {isOpen && (
        <div className="menu-panel">
          <p>
            <strong>{user.name}</strong>
            <span className="muted">{user.email}</span>
          </p>
          <Link to="/orders" onClick={close}>
            My rentals
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin/rentals" onClick={close}>
              Library desk
            </Link>
          )}
          <button type="button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
};
