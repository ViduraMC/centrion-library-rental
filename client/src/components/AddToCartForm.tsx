import { useState } from 'react';
import { Link } from 'react-router';
import { getErrorMessage } from '../api/client';
import type { Book } from '../api/types';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { StatusMessage } from './StatusMessage';

export const AddToCartForm = ({ book }: { book: Book }) => {
  const { maxQuantityPerLine } = useConfig();
  const { addItem } = useCart();
  const firstAvailable = book.formats.find(({ availableCopies }) => availableCopies > 0);
  const [format, setFormat] = useState(firstAvailable?.format);
  const [quantity, setQuantity] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [isAdded, setIsAdded] = useState(false);

  if (!format) return <p className="out-of-stock">All copies are rented out at the moment.</p>;

  const available = book.formats.find((stock) => stock.format === format)?.availableCopies ?? 0;
  const maxQuantity = Math.min(available, maxQuantityPerLine);

  const handleAdd = async () => {
    setIsSaving(true);
    setError(undefined);
    setIsAdded(false);
    try {
      await addItem({ bookId: book.id, format, quantity });
      setIsAdded(true);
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
      <label>
        Format
        <select
          value={format}
          onChange={(event) => {
            setFormat(event.target.value);
            setQuantity(1);
          }}
        >
          {book.formats.map((stock) => (
            <option key={stock.format} value={stock.format} disabled={stock.availableCopies === 0}>
              {stock.format} ({stock.availableCopies} of {stock.totalCopies} available)
            </option>
          ))}
        </select>
      </label>
      <label>
        Quantity
        <select value={quantity} onChange={(event) => setQuantity(Number(event.target.value))}>
          {Array.from({ length: maxQuantity }, (_, index) => (
            <option key={index}>{index + 1}</option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={isSaving}>
        Add to cart
      </button>
      <StatusMessage error={error} />
      {isAdded && (
        <p role="status" className="message message-info">
          Added. <Link to="/cart">View your cart</Link>
        </p>
      )}
    </form>
  );
};
