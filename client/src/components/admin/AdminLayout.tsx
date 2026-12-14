import { NavLink, Outlet } from 'react-router';

/** The frame around every page of the library staff. */
export const AdminLayout = () => (
  <>
    <nav className="tabs" aria-label="Library desk">
      <NavLink to="/admin/rentals">Rentals</NavLink>
      <NavLink to="/admin/books">Books</NavLink>
    </nav>
    <Outlet />
  </>
);
