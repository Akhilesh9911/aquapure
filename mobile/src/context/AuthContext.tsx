import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from '@firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { auth, db } from '@/lib/firebase';
import { registerForPush } from '@/lib/push';
import type { UserProfile } from '@/lib/types';

export interface SignUpInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'customer' | 'dealer';
  businessName?: string;
  gstin?: string;
  city?: string;
}

interface AuthValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isDealer: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

const makeReferralCode = () =>
  'AQ' + Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u);
    if (!u) {
      setProfile(null);
      setLoading(false);
    }
  }), []);

  // Live profile: role / dealer approval changes made in the admin panel apply instantly.
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    return onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
        setLoading(false);
      },
      () => setLoading(false),
    );
  }, [user]);

  useEffect(() => {
    if (profile?.uid) registerForPush(profile.uid);
  }, [profile?.uid]);

  const value = useMemo<AuthValue>(() => ({
    user,
    profile,
    loading,
    isDealer: profile?.role === 'dealer',
    signIn: async (email, password) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    signUp: async (input) => {
      const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      await updateProfile(cred.user, { displayName: input.name });
      const base = {
        uid: cred.user.uid,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        referralCode: makeReferralCode(),
        createdAt: serverTimestamp(),
      };
      const roleFields =
        input.role === 'dealer'
          ? { role: 'dealer', dealerStatus: 'pending', businessName: input.businessName?.trim() ?? '', gstin: input.gstin?.trim() ?? '', city: input.city?.trim() ?? '' }
          : { role: 'customer' };
      await setDoc(doc(db, 'users', cred.user.uid), { ...base, ...roleFields });
    },
    resetPassword: (email) => sendPasswordResetEmail(auth, email.trim()),
    signOut: () => firebaseSignOut(auth),
  }), [user, profile, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Turns Firebase error codes into short, human messages. */
export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/invalid-email': 'That email address looks invalid.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Please try again in a minute.',
    'auth/network-request-failed': 'No internet connection.',
  };
  return map[code] ?? (error instanceof Error ? error.message : 'Something went wrong.');
}
