import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { db } from '@/lib/firebase';
import type { DealerPrice, PricedProduct, Product } from '@/lib/types';
import { useAuth } from './AuthContext';

interface CatalogValue {
  products: PricedProduct[];
  byId: Record<string, PricedProduct>;
  loading: boolean;
  error: string | null;
}

const CatalogContext = createContext<CatalogValue | null>(null);

/**
 * Live catalog. Approved dealers additionally subscribe to `dealerPrices` (readable only by them
 * per security rules) and see wholesale prices + minimum bulk quantities.
 */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [dealerPrices, setDealerPrices] = useState<Record<string, DealerPrice>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isApprovedDealer = profile?.role === 'dealer' && profile.dealerStatus === 'approved';

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      query(collection(db, 'products'), where('active', '==', true)),
      (snap) => {
        setProducts(snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id })));
        setLoading(false);
        setError(null);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      },
    );
  }, [user]);

  useEffect(() => {
    if (!isApprovedDealer) return setDealerPrices({});
    return onSnapshot(collection(db, 'dealerPrices'), (snap) => {
      const map: Record<string, DealerPrice> = {};
      snap.docs.forEach((d) => (map[d.id] = d.data() as DealerPrice));
      setDealerPrices(map);
    });
  }, [isApprovedDealer]);

  const value = useMemo<CatalogValue>(() => {
    const priced = products
      .map((p): PricedProduct => {
        const dp = isApprovedDealer ? dealerPrices[p.id] : undefined;
        return { ...p, unitPrice: dp?.price ?? p.price, minQty: dp?.minQty ?? 1 };
      })
      .sort((a, b) => a.category.localeCompare(b.category) || b.rating - a.rating);
    return {
      products: priced,
      byId: Object.fromEntries(priced.map((p) => [p.id, p])),
      loading,
      error,
    };
  }, [products, dealerPrices, isApprovedDealer, loading, error]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
