import { useCallback } from 'react';
import { useParams } from 'react-router';
import { getBook } from '../api';
import { AddToCartForm } from '../components/AddToCartForm';
import { BookCover } from '../components/BookCover';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useConfig } from '../context/ConfigContext';
import { formatMoney } from '../utils/format';
import { useRequest } from '../hooks/useRequest';

export const BookPage = () => {
  const { id = '' } = useParams();
  const { currency, rentalDays } = useConfig();
  const load = useCallback(() => getBook(id), [id]);
  const { data: book, error, isLoading, reload } = useRequest(load);

  if (!book) return <StatusMessage error={error} isLoading={isLoading} onRetry={reload} />;
  return (
    <article className="book-detail">
      <BookCover coverImageId={book.coverImageId} alt={`Cover of ${book.title}`} size="large" />
      <div>
        <PageHeader
          title={book.title}
          description={`by ${book.author}`}
          back={{ to: '/', label: 'All books' }}
        />
        <p className="book-description">{book.description}</p>
        <dl className="facts">
          <div>
            <dt>Category</dt>
            <dd>{book.category}</dd>
          </div>
          <div>
            <dt>Rental period</dt>
            <dd>{rentalDays} days</dd>
          </div>
          <div>
            <dt>Fee per copy</dt>
            <dd>{formatMoney(book.rentalFeeCents, currency)}</dd>
          </div>
        </dl>
        <AddToCartForm book={book} />
      </div>
    </article>
  );
};
