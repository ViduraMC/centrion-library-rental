import { Link } from 'react-router';

export const NotFoundPage = () => (
  <>
    <title>Page not found | Library Rentals</title>
    <h1>Page not found</h1>
    <p>
      <Link to="/">Back to the books</Link>
    </p>
  </>
);
