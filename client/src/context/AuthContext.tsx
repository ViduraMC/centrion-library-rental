import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import * as api from '../api';
import { SESSION_ENDED_EVENT } from '../api/client';
import type { User } from '../api/types';
import { clearGuestItems, readGuestItems } from '../utils/guestCart';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  /** Both resolve to a message about the cart, if the customer needs to know something. */
  login: (input: Parameters<typeof api.login>[0]) => Promise<string | undefined>;
  register: (input: Parameters<typeof api.register>[0]) => Promise<string | undefined>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Moves the guest cart into the account. A problem here must not undo the login. */
const mergeGuestCart = async (): Promise<string | undefined> => {
  const items = readGuestItems();
  if (items.length === 0) return undefined;
  try {
    const { isAdjusted } = await api.mergeCart(items);
    clearGuestItems();
    return isAdjusted
      ? 'Some items in your cart were changed because fewer copies are available.'
      : undefined;
  } catch {
    return 'Your earlier cart could not be added to your account.';
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .getMe()
      .then(setUser)
      // Not being logged in is normal here.
      .catch(() => undefined)
      .finally(() => setIsLoading(false));
  }, []);

  // The login can end while the app is open, because it expires after some time.
  useEffect(() => {
    const handleSessionEnd = () => setUser(null);
    window.addEventListener(SESSION_ENDED_EVENT, handleSessionEnd);
    return () => window.removeEventListener(SESSION_ENDED_EVENT, handleSessionEnd);
  }, []);

  const startSession = async (signIn: Promise<User>) => {
    const signedInUser = await signIn;
    const message = await mergeGuestCart();
    setUser(signedInUser);
    return message;
  };

  const value: AuthContextValue = {
    user,
    isLoading,
    login: (input) => startSession(api.login(input)),
    register: (input) => startSession(api.register(input)),
    logout: async () => {
      await api.logout();
      setUser(null);
    },
  };
  return <AuthContext value={value}>{children}</AuthContext>;
};

export const useAuth = (): AuthContextValue => {
  const auth = use(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
};
