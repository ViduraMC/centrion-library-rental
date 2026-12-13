import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const root = document.getElementById('root');
if (!root) throw new Error('The #root element is missing');

createRoot(root).render(
  <StrictMode>
    <h1>Library Rentals</h1>
  </StrictMode>,
);
