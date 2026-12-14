import { Link } from 'react-router';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';

export const NotFoundPage = () => (
  <>
    <PageHeader title="Page not found" />
    <EmptyState
      title="There is nothing at this address"
      action={
        <Link to="/" className="button button-primary">
          Back to the books
        </Link>
      }
    >
      The link may be old or mistyped.
    </EmptyState>
  </>
);
