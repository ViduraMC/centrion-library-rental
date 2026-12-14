import { useCallback } from 'react';
import { listBooks } from '../api';
import { BookCard } from '../components/BookCard';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Pagination } from '../components/ui/Pagination';
import { SearchInput } from '../components/ui/SearchInput';
import { Select } from '../components/ui/Select';
import { StatusMessage } from '../components/ui/StatusMessage';
import { useConfig } from '../context/ConfigContext';
import { pluralize } from '../utils/format';
import { useFilters } from '../hooks/useFilters';
import { useRequest } from '../hooks/useRequest';

const SKELETON_COUNT = 10;
const toOption = (value: string) => ({ value, label: value });

export const CatalogPage = () => {
  const { categories, formats, rentalDays, fieldLimits } = useConfig();
  const { query, getFilter, setFilter, setSearch, clearFilters } = useFilters();
  const load = useCallback(() => listBooks(new URLSearchParams(query)), [query]);
  const { data: result, error, isLoading, reload } = useRequest(load);

  const search = getFilter('search');
  const isFiltered = ['search', 'category', 'format', 'availability'].some(getFilter);

  return (
    <>
      <PageHeader
        title="Books"
        description={`Pick a book, choose a format and keep it for ${rentalDays} days.`}
      />
      <div className="toolbar">
        <SearchInput
          label="Search books"
          placeholder="Search by title, author or description…"
          maxLength={fieldLimits.SEARCH_MAX}
          value={search}
          onSearch={setSearch}
        />
        <Select
          label="Category"
          isLabelHidden
          value={getFilter('category')}
          options={[{ value: '', label: 'All categories' }, ...categories.map(toOption)]}
          onChange={(value) => setFilter('category', value)}
        />
        <Select
          label="Format"
          isLabelHidden
          value={getFilter('format')}
          options={[{ value: '', label: 'All formats' }, ...formats.map(toOption)]}
          onChange={(value) => setFilter('format', value)}
        />
        <Select
          label="Availability"
          isLabelHidden
          value={getFilter('availability')}
          options={[
            { value: '', label: 'Any availability' },
            { value: 'available', label: 'Available now' },
          ]}
          onChange={(value) => setFilter('availability', value)}
        />
      </div>

      <StatusMessage error={error} onRetry={reload} />
      {!result && isLoading && (
        <ul className="book-grid" aria-label="Loading books">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <li key={index} className="skeleton-card" />
          ))}
        </ul>
      )}
      {result && (
        <div className={isLoading ? 'is-refreshing' : undefined} aria-busy={isLoading}>
          <div className="result-bar">
            <p role="status">
              {isLoading ? 'Searching…' : pluralize(result.meta.total, 'book')}
              {!isLoading && search && ` for “${search}”`}
            </p>
            {isFiltered && (
              <button
                type="button"
                className="button button-quiet button-small"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
          {result.data.length === 0 && (
            <EmptyState title="No books match your search">
              Try fewer letters, another category or another format.
            </EmptyState>
          )}
          <ul className="book-grid">
            {result.data.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </ul>
          <Pagination {...result.meta} />
        </div>
      )}
    </>
  );
};
