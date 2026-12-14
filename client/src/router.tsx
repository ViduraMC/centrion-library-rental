import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from './components/Layout';
import { RequireAuth } from './components/RequireAuth';
import { StatusMessage } from './components/ui/StatusMessage';
import { BookPage } from './pages/BookPage';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrderPage } from './pages/OrderPage';
import { OrdersPage } from './pages/OrdersPage';
import { RegisterPage } from './pages/RegisterPage';

/** Loads a staff page when it is opened for the first time. */
const staffPage = (name: keyof typeof import('./pages/admin')) => async () => ({
  Component: (await import('./pages/admin'))[name],
});

export const router = createBrowserRouter([
  {
    Component: Layout,
    HydrateFallback: () => <StatusMessage isLoading />,
    children: [
      { path: '/', Component: CatalogPage },
      { path: '/books/:id', Component: BookPage },
      { path: '/cart', Component: CartPage },
      { path: '/login', Component: LoginPage },
      { path: '/register', Component: RegisterPage },
      {
        element: <RequireAuth />,
        children: [
          { path: '/checkout', Component: CheckoutPage },
          { path: '/orders', Component: OrdersPage },
          { path: '/orders/:id', Component: OrderPage },
        ],
      },
      {
        path: '/admin',
        element: <RequireAuth role="admin" />,
        children: [
          { index: true, element: <Navigate to="/admin/rentals" replace /> },
          {
            lazy: staffPage('AdminLayout'),
            children: [
              { path: 'rentals', lazy: staffPage('RentalsPage') },
              { path: 'rentals/:id', lazy: staffPage('RentalPage') },
              { path: 'books', lazy: staffPage('BooksPage') },
              { path: 'books/new', lazy: staffPage('NewBookPage') },
              { path: 'books/:id', lazy: staffPage('EditBookPage') },
            ],
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);
