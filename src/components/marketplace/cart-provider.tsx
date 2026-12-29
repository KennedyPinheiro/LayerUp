"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartEntry = { productId: number; quantity: number; color?: string };
type CartContextValue = {
  items: CartEntry[];
  itemCount: number;
  addItem: (productId: number, quantity?: number, color?: string) => void;
  setQuantity: (productId: number, quantity: number, color?: string) => void;
  removeItem: (productId: number, color?: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const CART_STORAGE_KEY = "layerup-carrinho";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(parsed.filter((item): item is CartEntry =>
            typeof item?.productId === "number" && Number.isInteger(item.productId) &&
            typeof item?.quantity === "number" && Number.isInteger(item.quantity) && item.quantity > 0,
          ));
        }
      }
    } catch {
      localStorage.removeItem(CART_STORAGE_KEY);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items, loaded]);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    addItem(productId, quantity = 1, color) {
      setItems((current) => {
        const existing = current.find((item) => item.productId === productId && item.color === color);
        return existing
          ? current.map((item) => item.productId === productId && item.color === color ? { ...item, quantity: item.quantity + quantity } : item)
          : [...current, { productId, quantity, ...(color ? { color } : {}) }];
      });
    },
    setQuantity(productId, quantity, color) {
      if (quantity <= 0) {
        setItems((current) => current.filter((item) => item.productId !== productId || item.color !== color));
        return;
      }
      setItems((current) => current.map((item) => item.productId === productId && item.color === color ? { ...item, quantity } : item));
    },
    removeItem(productId, color) {
      setItems((current) => current.filter((item) => item.productId !== productId || item.color !== color));
    },
    clearCart() {
      setItems([]);
    },
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart precisa estar dentro de CartProvider");
  return context;
}
