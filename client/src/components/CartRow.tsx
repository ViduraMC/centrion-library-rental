import { Link } from 'react-router';
import type { CartLine } from '../api/types';
import { useConfig } from '../context/ConfigContext';
import { formatMoney } from '../utils/format';
import { BookCover } from './BookCover';
import { Icon } from './ui/Icon';
import { QuantityStepper } from './ui/QuantityStepper';

interface CartRowProps {
  line: CartLine;
  isDisabled: boolean;
  onUpdate: (quantity: number) => void;
  onRemove: () => void;
}

export const CartRow = ({ line, isDisabled, onUpdate, onRemove }: CartRowProps) => {
  const { currency, maxQuantityPerLine } = useConfig();
  return (
    <li className="cart-row">
      <BookCover coverImageId={line.coverImageId} size="medium" />
      <div className="cart-row-details">
        <Link to={`/books/${line.bookId}`} className="strong-link">
          {line.title}
        </Link>
        <p className="muted">{line.author}</p>
        <p className="muted">
          {line.format} · {formatMoney(line.rentalFeeCents, currency)} per copy
        </p>
        {line.quantity > line.availableCopies && (
          <p className="field-error">
            {line.availableCopies === 0
              ? 'No copies are available now. Please remove this book.'
              : `Only ${line.availableCopies} available now. Please lower the quantity.`}
          </p>
        )}
      </div>
      <strong className="amount">{formatMoney(line.lineTotalCents, currency)}</strong>
      <div className="cart-row-actions">
        <QuantityStepper
          label={`Copies of ${line.title}, ${line.format}`}
          value={line.quantity}
          max={Math.min(line.availableCopies, maxQuantityPerLine)}
          isDisabled={isDisabled}
          onChange={onUpdate}
        />
        <button
          type="button"
          className="button button-quiet button-small"
          disabled={isDisabled}
          aria-label={`Remove ${line.title}, ${line.format}`}
          onClick={onRemove}
        >
          <Icon name="trash" size={18} />
          Remove
        </button>
      </div>
    </li>
  );
};
