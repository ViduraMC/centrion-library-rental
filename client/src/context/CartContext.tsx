import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import * as api from '../api';
import { getErrorMessage } from '../api/client';
import type { Cart, CartItemInput } from '../api/types';
import * as guestCart from '../utils/guestCart';
import { useAuth } from './AuthContext';
import { useConfig } from './ConfigContext';

interface CartContextValue {
  cart: Cart | null;
  error: string | undefined;
  addItem: (item: CartItemInput) => Promise<void>;
  updateItem: (id: string, quantity: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  reload: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

/** One cart for the whole app: saved on the server after login, in the browser before it. */
export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user, isLoading } = useAuth();
  const config = useConfig();
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string>();
  const isGuest = user === null;

  const load = useCallback(() => (isGuest ? guestCart.loadGuestCart() : api.getCart()), [isGuest]);

  useEffect(() => {
    if (isLoading) return undefined;
    let isCurrent = true;
    load()
      .then((loaded) => {
        if (!isCurrent) return;
        setCart(loaded);
        setError(undefined);
      })
      .catch((loadError: unknown) => {
        if (!isCurrent) return;
        setCart(null);
        setError(getErrorMessage(loadError));
      });
    return () => {
      isCurrent = false;
    };
  }, [isLoading, load]);

  const value: CartContextValue = {
    cart,
    error,
    addItem: async (item) => {
      setCart(await (isGuest ? guestCart.addGuestItem(item, config) : api.addCartItem(item)));
    },
    updateItem: async (id, quantity) => {
      setCart(
        await (isGuest
          ? guestCart.updateGuestItem(id, quantity)
          : api.updateCartItem(id, quantity)),
      );
    },
    removeItem: async (id) => {
      setCart(await (isGuest ? guestCart.removeGuestItem(id) : api.removeCartItem(id)));
    },
    reload: async () => {
      setCart(await load());
    },
  };
  return <CartContext value={value}>{children}</CartContext>;
};

export const useCart = (): CartContextValue => {
  const cart = use(CartContext);
  if (!cart) throw new Error('useCart must be used inside CartProvider');
  return cart;
};
