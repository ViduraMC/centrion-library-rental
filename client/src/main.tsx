import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from './components/Layout';
import { RequireAuth } from './components/RequireAuth';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ConfigProvider } from './context/ConfigContext';
import { BookPage } from './pages/BookPage';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrderPage } from './pages/OrderPage';
import { OrdersPage } from './pages/OrdersPage';
import { RegisterPage } from './pages/RegisterPage';
import './styles.css';

const router = createBrowserRouter([
  {
    Component: Layout,
    children: [
      { path: '/', Component: CatalogPage },
      { path: '/books/:id', Component: BookPage },
      { path: '/cart', Component: CartPage },
      { path: '/login', Component: LoginPage },
      { path: '/register', Component: RegisterPage },
      {
        Component: RequireAuth,
        children: [
          { path: '/orders', Component: OrdersPage },
          { path: '/orders/:id', Component: OrderPage },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
]);

const root = document.getElementById('root');
if (!root) throw new Error('The #root element is missing');

createRoot(root).render(
  <StrictMode>
    <ConfigProvider>
      <AuthProvider>
        <CartProvider>
          <RouterProvider router={router} />
        </CartProvider>
      </AuthProvider>
    </ConfigProvider>
  </StrictMode>,
);
