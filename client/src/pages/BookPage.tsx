import { useCallback } from 'react';
import { useParams } from 'react-router';
import { getBook, getCoverUrl } from '../api';
import { AddToCartForm } from '../components/AddToCartForm';
import { StatusMessage } from '../components/StatusMessage';
import { useConfig } from '../context/ConfigContext';
import { formatMoney } from '../utils/format';
import { useRequest } from '../utils/useRequest';

export const BookPage = () => {
  const { id = '' } = useParams();
  const { currency, rentalDays } = useConfig();
  const load = useCallback(() => getBook(id), [id]);
  const { data: book, error, isLoading } = useRequest(load);

  if (!book) return <StatusMessage error={error} isLoading={isLoading} />;
  return (
    <article className="book-detail">
      <title>{`${book.title} | Library Rentals`}</title>
      <img
        src={getCoverUrl(book.coverImageId)}
        alt={`Cover of ${book.title}`}
        width={300}
        height={450}
      />
      <div>
        <h1>{book.title}</h1>
        <p>by {book.author}</p>
        <p className="muted">{book.category}</p>
        <p>{book.description}</p>
        <p>
          <strong>{formatMoney(book.rentalFeeCents, currency)}</strong> per copy for {rentalDays}{' '}
          days
        </p>
        <AddToCartForm key={book.id} book={book} />
      </div>
    </article>
  );
};
