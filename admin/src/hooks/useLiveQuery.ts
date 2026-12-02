'use client';

import { useEffect, useState } from 'react';
import { onSnapshot, type Query, type QueryDocumentSnapshot } from 'firebase/firestore';

export type DocMapper<T> = (snapshot: QueryDocumentSnapshot) => T;

/** Default mapper: document data (pending server timestamps estimated) plus its id. */
export function withId<T>(snapshot: QueryDocumentSnapshot): T {
  return { ...snapshot.data({ serverTimestamps: 'estimate' }), id: snapshot.id } as T;
}

interface LiveState<T> {
  query: Query | null;
  data: T[];
  /** Ids added after the first snapshot, i.e. documents that arrived while watching. */
  arrivals: string[];
  error: Error | null;
}

export interface LiveQueryResult<T> {
  data: T[];
  arrivals: string[];
  loading: boolean;
  error: Error | null;
}

/**
 * Realtime Firestore query via onSnapshot. Pass a memoised `query` (or null to
 * pause) and a module-level `mapper` so the subscription is stable.
 */
export function useLiveQuery<T>(query: Query | null, mapper: DocMapper<T> = withId): LiveQueryResult<T> {
  const [state, setState] = useState<LiveState<T>>({ query: null, data: [], arrivals: [], error: null });

  useEffect(() => {
    if (!query) return;
    let first = true;
    return onSnapshot(
      query,
      (snapshot) => {
        const added = first
          ? []
          : snapshot
              .docChanges()
              .filter((change) => change.type === 'added')
              .map((change) => change.doc.id);
        first = false;
        setState((prev) => ({
          query,
          data: snapshot.docs.map(mapper),
          arrivals: prev.query === query ? [...prev.arrivals, ...added] : added,
          error: null,
        }));
      },
      (error) => setState({ query, data: [], arrivals: [], error }),
    );
  }, [query, mapper]);

  const current = state.query === query;
  return {
    data: current ? state.data : [],
    arrivals: current ? state.arrivals : [],
    loading: query !== null && !current,
    error: current ? state.error : null,
  };
}
