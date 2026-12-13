import { Link, useSearchParams } from 'react-router';
import type { PageMeta } from '../api/types';

/** Previous and next links that keep the other search parameters. */
export const Pagination = ({ page, totalPages }: PageMeta) => {
  const [searchParams] = useSearchParams();
  if (totalPages <= 1) return null;

  const linkTo = (target: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(target));
    return `?${params.toString()}`;
  };

  return (
    <nav className="pagination" aria-label="Pages">
      {page > 1 && <Link to={linkTo(page - 1)}>Previous</Link>}
      <span>
        Page {page} of {totalPages}
      </span>
      {page < totalPages && <Link to={linkTo(page + 1)}>Next</Link>}
    </nav>
  );
};
