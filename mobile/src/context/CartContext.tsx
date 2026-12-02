import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { PricedProduct } from '@/lib/types';
import { useAuth } from './AuthContext';
import { useCatalog } from './CatalogContext';

export interface CartLine {
  product: PricedProduct;
  qty: number;
}

interface CartValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  shipping: number;
  total: number;
  qtyOf: (productId: string) => number;
  setQty: (productId: string, qty: number) => void;
  add: (productId: string, qty?: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartValue | null>(null);

/** Same shipping rule as the server (server re-computes; this is only a preview). */
export const shippingFor = (subtotal: number, isDealer: boolean) => (isDealer || subtotal >= 999 || subtotal === 0 ? 0 : 49);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, isDealer } = useAuth();
  const { byId } = useCatalog();
  const [qtys, setQtys] = useState<Record<string, number>>({});
  const storageKey = user ? `aquapure.cart.${user.uid}` : null;

  // Each account has its own persisted cart.
  useEffect(() => {
    if (!storageKey) return setQtys({});
    AsyncStorage.getItem(storageKey).then((raw) => setQtys(raw ? JSON.parse(raw) : {}));
  }, [storageKey]);

  const persist = useCallback(
    (next: Record<string, number>) => {
      setQtys(next);
      if (storageKey) AsyncStorage.setItem(storageKey, JSON.stringify(next));
    },
    [storageKey],
  );

  const value = useMemo<CartValue>(() => {
    const lines = Object.entries(qtys)
      .map(([id, qty]) => ({ product: byId[id], qty }))
      .filter((l): l is CartLine => Boolean(l.product) && l.qty > 0);
    const subtotal = lines.reduce((sum, l) => sum + l.product.unitPrice * l.qty, 0);
    const shipping = shippingFor(subtotal, isDealer);
    const setQty = (productId: string, qty: number) => {
      const next = { ...qtys };
      if (qty <= 0) delete next[productId];
      else next[productId] = qty;
      persist(next);
    };
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
      qtyOf: (id) => qtys[id] ?? 0,
      setQty,
      add: (id, qty) => {
        const min = byId[id]?.minQty ?? 1;
        setQty(id, (qtys[id] ?? 0) + (qty ?? min));
      },
      clear: () => persist({}),
    };
  }, [qtys, byId, isDealer, persist]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
