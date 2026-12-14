import { createBrowserRouter } from 'react-router';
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
      { path: '*', Component: NotFoundPage },
    ],
  },
]);
