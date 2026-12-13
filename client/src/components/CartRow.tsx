import { Link } from 'react-router';
import { getCoverUrl } from '../api';
import type { CartLine } from '../api/types';
import { useConfig } from '../context/ConfigContext';
import { formatMoney } from '../utils/format';

interface CartRowProps {
  line: CartLine;
  isDisabled: boolean;
  onUpdate: (quantity: number) => void;
  onRemove: () => void;
}

export const CartRow = ({ line, isDisabled, onUpdate, onRemove }: CartRowProps) => {
  const { currency, maxQuantityPerLine } = useConfig();
  const allowed = Math.min(line.availableCopies, maxQuantityPerLine);
  // The saved quantity stays selectable, even if copies were rented out in the meantime.
  const optionCount = Math.max(allowed, line.quantity);

  return (
    <tr>
      <td>
        <img src={getCoverUrl(line.coverImageId)} alt="" width={48} height={72} />
      </td>
      <td>
        <Link to={`/books/${line.bookId}`}>{line.title}</Link>
        <br />
        <span className="muted">{line.author}</span>
        {line.quantity > line.availableCopies && (
          <p className="out-of-stock">Only {line.availableCopies} available</p>
        )}
      </td>
      <td>{line.format}</td>
      <td>
        <select
          aria-label={`Quantity of ${line.title}, ${line.format}`}
          value={line.quantity}
          disabled={isDisabled}
          onChange={(event) => onUpdate(Number(event.target.value))}
        >
          {Array.from({ length: optionCount }, (_, index) => (
            <option key={index}>{index + 1}</option>
          ))}
        </select>
      </td>
      <td className="amount">{formatMoney(line.lineTotalCents, currency)}</td>
      <td>
        <button
          type="button"
          disabled={isDisabled}
          aria-label={`Remove ${line.title}, ${line.format}`}
          onClick={onRemove}
        >
          Remove
        </button>
      </td>
    </tr>
  );
};
