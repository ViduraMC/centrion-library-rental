import { Link, useSearchParams } from 'react-router';
import type { PageMeta } from '../../api/types';
import { Icon } from './Icon';

/** The first, the last and the pages around the current one. */
const getVisiblePages = (page: number, totalPages: number): number[] =>
  Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (number) => number === 1 || number === totalPages || Math.abs(number - page) <= 1,
  );

/** Page links that keep the other search parameters. */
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
      {page > 1 && (
        <Link to={linkTo(page - 1)} aria-label="Previous page">
          <Icon name="arrowLeft" size={18} />
        </Link>
      )}
      {getVisiblePages(page, totalPages).map((number) => (
        <Link
          key={number}
          to={linkTo(number)}
          aria-label={`Page ${number}`}
          aria-current={number === page ? 'page' : undefined}
        >
          {number}
        </Link>
      ))}
      {page < totalPages && (
        <Link to={linkTo(page + 1)} aria-label="Next page">
          <Icon name="arrowRight" size={18} />
        </Link>
      )}
    </nav>
  );
};
