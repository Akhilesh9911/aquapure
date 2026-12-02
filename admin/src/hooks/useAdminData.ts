'use client';

import { useMemo } from 'react';
import { collection, limit, orderBy, query, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import { useAdmin } from '@/components/auth/AuthProvider';
import { useLiveQuery } from '@/hooks/useLiveQuery';
import type {
  DealerPrice,
  InstagramPost,
  Order,
  Product,
  Role,
  ServiceRequest,
  UserProfile,
} from '@/lib/types';

/** Realtime collection hooks for the admin pages (all backed by onSnapshot). */

const LIST_LIMIT = 500;

const toUser = (snapshot: QueryDocumentSnapshot) =>
  ({ ...snapshot.data({ serverTimestamps: 'estimate' }), uid: snapshot.id }) as UserProfile;

const toDealerPrice = (snapshot: QueryDocumentSnapshot) =>
  ({ ...snapshot.data(), productId: snapshot.id }) as DealerPrice;

export function useOrders() {
  const { db } = useAdmin();
  const q = useMemo(() => query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(LIST_LIMIT)), [db]);
  return useLiveQuery<Order>(q);
}

export function useServiceRequests() {
  const { db } = useAdmin();
  const q = useMemo(
    () => query(collection(db, 'serviceRequests'), orderBy('createdAt', 'desc'), limit(LIST_LIMIT)),
    [db],
  );
  return useLiveQuery<ServiceRequest>(q);
}

/** Users with a role, newest first (sorted client-side to avoid a composite index). */
export function useUsersByRole(role: Role) {
  const { db } = useAdmin();
  const q = useMemo(() => query(collection(db, 'users'), where('role', '==', role)), [db, role]);
  const result = useLiveQuery(q, toUser);
  const data = useMemo(
    () => [...result.data].sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)),
    [result.data],
  );
  return { ...result, data };
}

export function useProducts() {
  const { db } = useAdmin();
  const q = useMemo(() => query(collection(db, 'products'), orderBy('name')), [db]);
  return useLiveQuery<Product>(q);
}

export function useDealerPrices() {
  const { db } = useAdmin();
  const q = useMemo(() => query(collection(db, 'dealerPrices')), [db]);
  const result = useLiveQuery(q, toDealerPrice);
  const byProduct = useMemo(() => new Map(result.data.map((price) => [price.productId, price])), [result.data]);
  return { ...result, byProduct };
}

export function useInstagramPosts() {
  const { db } = useAdmin();
  const q = useMemo(() => query(collection(db, 'instagramPosts'), orderBy('createdAt', 'desc'), limit(100)), [db]);
  return useLiveQuery<InstagramPost>(q);
}
