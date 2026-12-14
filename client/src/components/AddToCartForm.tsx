import { useState } from 'react';
import { Link } from 'react-router';
import { getErrorMessage } from '../api/client';
import type { Book } from '../api/types';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { useToast } from '../context/ToastContext';
import { formatMoney, pluralize } from '../utils/format';
import { QuantityStepper } from './ui/QuantityStepper';
import { StatusMessage } from './ui/StatusMessage';

export const AddToCartForm = ({ book }: { book: Book }) => {
  const { currency, maxQuantityPerLine } = useConfig();
  const { cart, addItem } = useCart();
  const showToast = useToast();
  const firstAvailable = book.formats.find(({ availableCopies }) => availableCopies > 0);
  const [format, setFormat] = useState(firstAvailable?.format);
  const [quantity, setQuantity] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();

  if (!format) {
    return (
      <p className="notice">
        All copies are rented out at the moment. Please check again in a few days.
      </p>
    );
  }

  const available = book.formats.find((stock) => stock.format === format)?.availableCopies ?? 0;
  const inCart =
    cart?.items.find((line) => line.bookId === book.id && line.format === format)?.quantity ?? 0;
  const remaining = Math.min(available, maxQuantityPerLine) - inCart;

  const handleAdd = async () => {
    setIsSaving(true);
    setError(undefined);
    try {
      await addItem({ bookId: book.id, format, quantity });
      showToast(`Added ${pluralize(quantity, 'copy', 'copies')} of ${book.title} to your cart`);
      setQuantity(1);
    } catch (addError) {
      setError(getErrorMessage(addError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      className="add-to-cart"
      onSubmit={(event) => {
        event.preventDefault();
        void handleAdd();
      }}
    >
      <fieldset className="format-options">
        <legend className="field-label">Format</legend>
        {book.formats.map((stock) => (
          <label key={stock.format} className="format-option">
            <input
              type="radio"
              name="format"
              value={stock.format}
              checked={stock.format === format}
              disabled={stock.availableCopies === 0}
              onChange={() => {
                setFormat(stock.format);
                setQuantity(1);
              }}
            />
            <span>{stock.format}</span>
            <span className="muted">
              {stock.availableCopies} of {stock.totalCopies} available
            </span>
          </label>
        ))}
      </fieldset>

      {remaining > 0 ? (
        <div className="add-to-cart-actions">
          <QuantityStepper
            label="Number of copies"
            value={quantity}
            max={remaining}
            isDisabled={isSaving}
            onChange={setQuantity}
          />
          <button type="submit" className="button button-primary" disabled={isSaving}>
            Add to cart · {formatMoney(book.rentalFeeCents * quantity, currency)}
          </button>
        </div>
      ) : (
        <p className="muted">Your cart already holds every copy you can rent in this format.</p>
      )}
      <StatusMessage error={error} />
      {inCart > 0 && (
        <div className="notice">
          <p>
            In your cart: {inCart} × {format}
          </p>
          <Link to="/cart" className="button button-small">
            View cart
          </Link>
        </div>
      )}
    </form>
  );
};
