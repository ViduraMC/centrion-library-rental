import { Link } from 'react-router';
import { getCoverUrl } from '../api';
import type { Book } from '../api/types';
import { useConfig } from '../context/ConfigContext';
import { formatMoney } from '../utils/format';

export const BookCard = ({ book }: { book: Book }) => {
  const { currency } = useConfig();
  const isAvailable = book.availableCopies > 0;
  return (
    <li className="book-card">
      <Link to={`/books/${book.id}`}>
        <img
          className="cover"
          src={getCoverUrl(book.coverImageId)}
          alt=""
          width={240}
          height={360}
          loading="lazy"
        />
        <h2>{book.title}</h2>
        <p className="muted">{book.author}</p>
        <p className="book-card-facts">
          <strong>{formatMoney(book.rentalFeeCents, currency)}</strong>
          <span className={`pill ${isAvailable ? 'pill-positive' : 'pill-neutral'}`}>
            {isAvailable ? `${book.availableCopies} available` : 'All rented'}
          </span>
        </p>
      </Link>
    </li>
  );
};
