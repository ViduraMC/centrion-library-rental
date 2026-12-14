import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ConfigProvider } from './context/ConfigContext';
import { ToastProvider } from './context/ToastContext';
import { router } from './router';
import './styles/index.css';

const root = document.getElementById('root');
if (!root) throw new Error('The #root element is missing');

createRoot(root).render(
  <StrictMode>
    <ConfigProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <RouterProvider router={router} />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ConfigProvider>
  </StrictMode>,
);
