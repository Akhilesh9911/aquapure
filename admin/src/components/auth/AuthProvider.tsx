'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { doc, getDoc, type Firestore } from 'firebase/firestore';
import { firebaseClient } from '@/lib/client/firebase';
import type { UserProfile } from '@/lib/types';

export type AuthState =
  | { status: 'loading' }
  | { status: 'signed_out' }
  | { status: 'unauthorized'; email: string | null }
  | { status: 'admin'; user: User; profile: UserProfile; db: Firestore };

const AuthContext = createContext<AuthState>({ status: 'loading' });

export function signOut() {
  return firebaseSignOut(firebaseClient().auth);
}

async function loadProfile(db: Firestore, uid: string): Promise<UserProfile | null> {
  try {
    const snapshot = await getDoc(doc(db, 'users', uid));
    return snapshot.exists() ? ({ ...snapshot.data(), uid } as UserProfile) : null;
  } catch {
    return null; // rules deny reads of missing/other profiles
  }
}

/** Tracks Firebase Auth and admits only users whose profile role is 'admin'. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });

  useEffect(() => {
    const { auth, db } = firebaseClient();
    return onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState({ status: 'signed_out' });
        return;
      }
      setState({ status: 'loading' });
      const profile = await loadProfile(db, user.uid);
      setState(
        profile?.role === 'admin'
          ? { status: 'admin', user, profile, db }
          : { status: 'unauthorized', email: user.email },
      );
    });
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuthState(): AuthState {
  return useContext(AuthContext);
}

/** For components rendered inside the admin shell (after the gate). */
export function useAdmin() {
  const state = useContext(AuthContext);
  if (state.status !== 'admin') throw new Error('useAdmin must be used inside the admin gate');
  return state;
}
