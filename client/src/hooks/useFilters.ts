import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Filters that live in the URL, so a search can be shared and the back button works.
 * Changing a filter always goes back to the first page.
 */
export const useFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const setFilter = useCallback(
    (name: string, value: string, options?: { replace?: boolean }) => {
      // Read from the address itself: the values of the last render are too old when someone
      // changes two filters quickly.
      const next = new URLSearchParams(window.location.search);
      if (value) next.set(name, value);
      else next.delete(name);
      next.delete('page');
      setSearchParams(next, { preventScrollReset: true, ...options });
    },
    [setSearchParams],
  );

  // Typing replaces the history entry, so the back button does not go back letter by letter.
  const setSearch = useCallback(
    (text: string) => setFilter('search', text, { replace: true }),
    [setFilter],
  );

  return {
    query: searchParams.toString(),
    getFilter: (name: string) => searchParams.get(name) ?? '',
    setFilter,
    setSearch,
    clearFilters: () => setSearchParams({}, { preventScrollReset: true }),
  };
};
