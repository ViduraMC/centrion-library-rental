import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { listBooks } from '../api';
import { BookCard } from '../components/BookCard';
import { Pagination } from '../components/Pagination';
import { StatusMessage } from '../components/StatusMessage';
import { useConfig } from '../context/ConfigContext';
import { useRequest } from '../utils/useRequest';

const SEARCH_MAX_LENGTH = 100;

/** The filters live in the URL, so a search can be shared and the back button works. */
export const CatalogPage = () => {
  const { categories, formats } = useConfig();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();
  const load = useCallback(() => listBooks(new URLSearchParams(query)), [query]);
  const { data: result, error, isLoading } = useRequest(load);

  const applyFilters = (form: HTMLFormElement) => {
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (typeof value === 'string' && value.trim()) params.set(name, value.trim());
    }
    setSearchParams(params);
  };

  return (
    <>
      <title>Books | Library Rentals</title>
      <h1>Books</h1>
      <form
        // Remounts the form when the URL changes, for example with the back button.
        key={query}
        className="filters"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          applyFilters(event.currentTarget);
        }}
      >
        <label>
          Search
          <input
            type="search"
            name="search"
            maxLength={SEARCH_MAX_LENGTH}
            placeholder="Title, author or description"
            defaultValue={searchParams.get('search') ?? ''}
          />
        </label>
        <label>
          Category
          <select name="category" defaultValue={searchParams.get('category') ?? ''}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          Format
          <select name="format" defaultValue={searchParams.get('format') ?? ''}>
            <option value="">All formats</option>
            {formats.map((format) => (
              <option key={format}>{format}</option>
            ))}
          </select>
        </label>
        <label>
          Availability
          <select name="availability" defaultValue={searchParams.get('availability') ?? 'all'}>
            <option value="all">All books</option>
            <option value="available">Available now</option>
          </select>
        </label>
        <button type="submit">Search</button>
      </form>

      <StatusMessage error={error} isLoading={isLoading} />
      {result && (
        <>
          <p role="status">
            {result.meta.total === 0
              ? 'No books match your search.'
              : `${result.meta.total} ${result.meta.total === 1 ? 'book' : 'books'} found`}
          </p>
          <ul className="book-grid">
            {result.data.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </ul>
          <Pagination {...result.meta} />
        </>
      )}
    </>
  );
};
