import { useCallback } from 'react';
import { Link } from 'react-router';
import { listBooks } from '../../api';
import { BookCover } from '../../components/BookCover';
import { EmptyState } from '../../components/ui/EmptyState';
import { Icon } from '../../components/ui/Icon';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { StatusMessage } from '../../components/ui/StatusMessage';
import { useConfig } from '../../context/ConfigContext';
import { formatMoney } from '../../utils/format';
import { useFilters } from '../../hooks/useFilters';
import { useRequest } from '../../hooks/useRequest';

export const BooksPage = () => {
  const { categories, currency, fieldLimits } = useConfig();
  const { query, getFilter, setFilter, setSearch } = useFilters();
  const load = useCallback(() => listBooks(new URLSearchParams(query)), [query]);
  const { data: result, error, isLoading, reload } = useRequest(load);

  return (
    <>
      <PageHeader
        title="Books"
        description="Add books, change their details and manage their copies."
        actions={
          <Link to="/admin/books/new" className="button button-primary">
            <Icon name="plus" size={18} />
            Add book
          </Link>
        }
      />
      <div className="toolbar">
        <SearchInput
          label="Search books"
          placeholder="Search by title, author or description…"
          maxLength={fieldLimits.SEARCH_MAX}
          value={getFilter('search')}
          onSearch={setSearch}
        />
        <Select
          label="Category"
          isLabelHidden
          value={getFilter('category')}
          options={[
            { value: '', label: 'All categories' },
            ...categories.map((value) => ({ value, label: value })),
          ]}
          onChange={(value) => setFilter('category', value)}
        />
      </div>
      <StatusMessage error={error} isLoading={isLoading && !result} onRetry={reload} />
      {result?.data.length === 0 && (
        <EmptyState title="No books found">Try another search, or add a new book.</EmptyState>
      )}
      {result && result.data.length > 0 && (
        <div className={isLoading ? 'is-refreshing' : undefined} aria-busy={isLoading}>
          <div className="card table-card">
            <table>
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Category</th>
                  <th className="amount">Fee</th>
                  <th className="amount">On the shelf</th>
                  <th>
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((book) => (
                  <tr key={book.id}>
                    <td data-label="Book">
                      <div className="book-cell">
                        <BookCover coverImageId={book.coverImageId} size="small" />
                        <div>
                          {book.title}
                          <span className="muted">{book.author}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Category">{book.category}</td>
                    <td data-label="Fee" className="amount">
                      {formatMoney(book.rentalFeeCents, currency)}
                    </td>
                    <td data-label="On the shelf" className="amount">
                      {book.availableCopies} of{' '}
                      {book.formats.reduce((sum, { totalCopies }) => sum + totalCopies, 0)}
                    </td>
                    <td className="amount">
                      <Link
                        to={`/admin/books/${book.id}`}
                        className="button button-small"
                        aria-label={`Edit ${book.title}`}
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination {...result.meta} />
        </div>
      )}
    </>
  );
};
