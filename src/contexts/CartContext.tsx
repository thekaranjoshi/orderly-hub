import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useMemo, useRef } from 'react';
import { CartItem, Product } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const previousUserIdRef = useRef<string | null>(user?.id ?? null);
  const cartStorageKey = useMemo(
    () => (user?.id ? `cart:${user.id}` : null),
    [user?.id]
  );

  useEffect(() => {
    const previousUserId = previousUserIdRef.current;
    const currentUserId = user?.id ?? null;

    if (previousUserId && !currentUserId) {
      localStorage.removeItem(`cart:${previousUserId}`);
    }

    if (!cartStorageKey) {
      setItems([]);
      localStorage.removeItem('cart');
      previousUserIdRef.current = currentUserId;
      return;
    }

    const stored = localStorage.getItem(cartStorageKey);

    if (stored) {
      try {
        setItems(JSON.parse(stored));
      } catch {
        setItems([]);
      }
    } else {
      const legacyStored = localStorage.getItem('cart');
      if (legacyStored) {
        try {
          setItems(JSON.parse(legacyStored));
        } catch {
          setItems([]);
        }
        localStorage.removeItem('cart');
      } else {
        setItems([]);
      }
    }

    previousUserIdRef.current = currentUserId;
  }, [cartStorageKey, user?.id]);

useEffect(() => {
  if (!cartStorageKey) return;
  localStorage.setItem(cartStorageKey, JSON.stringify(items));
}, [cartStorageKey, items]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    setItems(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { productId: product.id, quantity, product }];
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems(prev => prev.filter(item => item.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems(prev =>
      prev.map(item =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  }, [removeItem]);

  const clearCart = useCallback(() => {
  setItems([]);
  if (cartStorageKey) {
    localStorage.removeItem(cartStorageKey);
  }
  localStorage.removeItem('cart');
}, [cartStorageKey]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQuantity, clearCart, totalItems }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};
