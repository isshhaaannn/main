'use client';

import { Provider } from 'react-redux';
import { store } from '../lib/store';
import { AuthProvider } from '../lib/AuthContext';
import { CartProvider } from '../lib/CartContext';
import CartSync from '@/components/cart/CartSync';
import SavedSync from '@/components/general/SavedSync';

export default function Providers({ children }) {
  return (
    <Provider store={store}>
      <AuthProvider>
        <CartProvider>
          <CartSync />
          <SavedSync />
          {children}
        </CartProvider>
      </AuthProvider>
    </Provider>
  );
}
