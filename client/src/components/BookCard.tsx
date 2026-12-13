import { Link } from 'react-router';
import { getCoverUrl } from '../api';
import type { Book } from '../api/types';
import { useConfig } from '../context/ConfigContext';
import { formatMoney } from '../utils/format';

export const BookCard = ({ book }: { book: Book }) => {
  const { currency } = useConfig();
  return (
    <li className="book-card">
      <Link to={`/books/${book.id}`}>
        <img src={getCoverUrl(book.coverImageId)} alt="" width={200} height={300} loading="lazy" />
        <h2>{book.title}</h2>
      </Link>
      <p>{book.author}</p>
      <p className="muted">
        {book.category} · {book.formats.map(({ format }) => format).join(', ')}
      </p>
      <p>{formatMoney(book.rentalFeeCents, currency)}</p>
      <p className={book.availableCopies > 0 ? 'in-stock' : 'out-of-stock'}>
        {book.availableCopies > 0 ? `${book.availableCopies} available` : 'None available'}
      </p>
    </li>
  );
};
