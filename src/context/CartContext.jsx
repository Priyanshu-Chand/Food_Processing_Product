import { createContext, useEffect, useMemo, useState } from 'react';

export const CartContext = createContext(null);
const STORAGE_KEY = 'himshakti-cart-v1';

const readCart = () => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.filter((item) => item?.id && Number.isInteger(item.quantity) && item.quantity > 0) : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    total: items.reduce((total, item) => total + Number(item.priceValue || 0) * item.quantity, 0),
    addItem(product, quantity = 1) {
      const safeQuantity = Math.max(1, Math.min(50, Number(quantity) || 1));
      setItems((current) => {
        const index = current.findIndex((item) => item.id === product.id);
        if (index < 0) return [...current, { ...product, quantity: safeQuantity }];
        return current.map((item, itemIndex) => itemIndex === index ? { ...item, quantity: Math.min(50, item.quantity + safeQuantity) } : item);
      });
    },
    updateQuantity(id, quantity) {
      const safeQuantity = Math.max(0, Math.min(50, Number(quantity) || 0));
      setItems((current) => safeQuantity === 0 ? current.filter((item) => item.id !== id) : current.map((item) => item.id === id ? { ...item, quantity: safeQuantity } : item));
    },
    removeItem(id) { setItems((current) => current.filter((item) => item.id !== id)); },
    clearCart() { setItems([]); },
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
