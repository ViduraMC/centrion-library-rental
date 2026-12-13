import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { checkout } from '../api';
import { getErrorMessage } from '../api/client';
import { CartRow } from '../components/CartRow';
import type { NavigationState } from '../components/Layout';
import { StatusMessage } from '../components/StatusMessage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { formatMoney } from '../utils/format';

const LOGIN_STATE: NavigationState = { from: '/cart' };
const CONFIRMED_STATE: NavigationState = {
  message: 'Your rental is confirmed. We are sending the details to your email.',
};

export const CartPage = () => {
  const { user } = useAuth();
  const { currency, rentalDays } = useConfig();
  const { cart, error: loadError, updateItem, removeItem, reload } = useCart();
  const navigate = useNavigate();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string>();

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    setError(undefined);
    try {
      await action();
    } catch (actionError) {
      setError(getErrorMessage(actionError));
      // The stock may have changed, so show the current numbers next to the error.
      await reload().catch(() => undefined);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCheckout = () =>
    run(async () => {
      const order = await checkout();
      await navigate(`/orders/${order.id}`, { state: CONFIRMED_STATE });
      await reload().catch(() => undefined);
    });

  if (!cart) return <StatusMessage error={loadError} isLoading={!loadError} />;
  if (cart.items.length === 0) {
    return (
      <>
        <title>Cart | Library Rentals</title>
        <h1>Your cart</h1>
        <p>
          Your cart is empty. <Link to="/">Browse books</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <title>Cart | Library Rentals</title>
      <h1>Your cart</h1>
      <StatusMessage error={error} />
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>
                <span className="visually-hidden">Cover</span>
              </th>
              <th>Book</th>
              <th>Format</th>
              <th>Quantity</th>
              <th className="amount">Fee</th>
              <th>
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {cart.items.map((line) => (
              <CartRow
                key={line.id}
                line={line}
                isDisabled={isBusy}
                onUpdate={(quantity) => void run(() => updateItem(line.id, quantity))}
                onRemove={() => void run(() => removeItem(line.id))}
              />
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={4} scope="row">
                Total fee
              </th>
              <td className="amount">
                <strong>{formatMoney(cart.totalFeeCents, currency)}</strong>
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="muted">
        Books are due back {rentalDays} days after checkout. This is a demo, so no payment is taken.
      </p>
      {user ? (
        <button type="button" disabled={isBusy} onClick={handleCheckout}>
          Confirm rental
        </button>
      ) : (
        <p>
          <Link to="/login" state={LOGIN_STATE}>
            Log in
          </Link>{' '}
          or{' '}
          <Link to="/register" state={LOGIN_STATE}>
            create an account
          </Link>{' '}
          to check out. Your cart comes with you.
        </p>
      )}
    </>
  );
};
