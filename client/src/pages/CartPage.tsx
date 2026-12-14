import { useState } from 'react';
import { Link } from 'react-router';
import { getErrorMessage } from '../api/client';
import type { CartLine } from '../api/types';
import { CartRow } from '../components/CartRow';
import type { NavigationState } from '../hooks/useNavigationState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { useToast } from '../context/ToastContext';
import { formatMoney, pluralize } from '../utils/format';

const LOGIN_STATE: NavigationState = {
  from: '/checkout',
  message: 'Log in or register to continue. Your cart is saved.',
};

export const CartPage = () => {
  const { user } = useAuth();
  const { currency, rentalDays } = useConfig();
  const { cart, error: loadError, updateItem, removeItem, reload } = useCart();
  const showToast = useToast();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [lineToRemove, setLineToRemove] = useState<CartLine>();

  const handleUpdate = async (id: string, quantity: number) => {
    setIsBusy(true);
    setError(undefined);
    try {
      await updateItem(id, quantity);
    } catch (updateError) {
      setError(getErrorMessage(updateError));
      // The stock may have changed, so show the current numbers next to the error.
      await reload().catch(() => undefined);
    } finally {
      setIsBusy(false);
    }
  };

  if (!cart) return <StatusMessage error={loadError} isLoading={!loadError} />;
  const copyCount = cart.items.reduce((sum, { quantity }) => sum + quantity, 0);
  const isStockShort = cart.items.some((line) => line.quantity > line.availableCopies);

  return (
    <>
      <PageHeader title="Your cart" />
      <StatusMessage error={error} />
      {cart.items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          action={
            <Link to="/" className="button button-primary">
              Browse books
            </Link>
          }
        >
          Books you want to rent appear here.
        </EmptyState>
      ) : (
        <div className="split">
          <ul className="card cart-list">
            {cart.items.map((line) => (
              <CartRow
                key={line.id}
                line={line}
                isDisabled={isBusy}
                onUpdate={(quantity) => void handleUpdate(line.id, quantity)}
                onRemove={() => setLineToRemove(line)}
              />
            ))}
          </ul>
          <section className="card summary" aria-label="Summary">
            <h2>Summary</h2>
            <dl className="summary-lines">
              <div>
                <dt>{pluralize(copyCount, 'copy', 'copies')}</dt>
                <dd>{formatMoney(cart.totalFeeCents, currency)}</dd>
              </div>
              <div>
                <dt>Rental period</dt>
                <dd>{rentalDays} days</dd>
              </div>
              <div className="summary-total">
                <dt>Total fee</dt>
                <dd>{formatMoney(cart.totalFeeCents, currency)}</dd>
              </div>
            </dl>
            {isStockShort ? (
              <p className="field-error">Some books need your attention before you can go on.</p>
            ) : (
              <Link
                to={user ? '/checkout' : '/login'}
                state={user ? undefined : LOGIN_STATE}
                className="button button-primary button-wide"
              >
                Continue to checkout
              </Link>
            )}
            <Link to="/" className="button button-wide">
              Keep browsing
            </Link>
          </section>
        </div>
      )}
      {lineToRemove && (
        <ConfirmDialog
          title="Remove this book?"
          confirmLabel="Remove"
          isDanger
          onConfirm={async () => {
            await removeItem(lineToRemove.id);
            showToast(`${lineToRemove.title} was removed from your cart`);
          }}
          onClose={() => setLineToRemove(undefined)}
        >
          <p>
            <strong>{lineToRemove.title}</strong> ({lineToRemove.format},{' '}
            {pluralize(lineToRemove.quantity, 'copy', 'copies')}) will be taken out of your cart.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
};
