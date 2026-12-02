'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { LoaderCircle, Settings, ShieldAlert } from 'lucide-react';
import { signOut } from '@/components/auth/AuthProvider';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/Fields';
import { firebaseClient } from '@/lib/client/firebase';

function CenteredCard({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-sky-100 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-brand-900/5">
        <div className="mb-8">
          <Logo />
        </div>
        {children}
      </div>
    </main>
  );
}

export function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      <LoaderCircle className="size-8 animate-spin text-brand-500" aria-label="Loading" />
    </main>
  );
}

const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.',
  'auth/network-request-failed': 'Network error. Check your connection.',
};

export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(firebaseClient().auth, email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      setError(AUTH_ERRORS[code] ?? 'Sign-in failed. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <CenteredCard>
      <h1 className="text-xl font-semibold text-slate-900">Sign in</h1>
      <p className="mt-1 text-sm text-slate-500">Manage orders, dealers and service requests.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <Button type="submit" loading={submitting} className="w-full">
          Sign in
        </Button>
      </form>
    </CenteredCard>
  );
}

export function NotAuthorizedScreen({ email }: { email: string | null }) {
  return (
    <CenteredCard>
      <div className="mb-4 grid size-11 place-items-center rounded-full bg-rose-50 text-rose-600">
        <ShieldAlert className="size-6" aria-hidden />
      </div>
      <h1 className="text-xl font-semibold text-slate-900">Not authorized</h1>
      <p className="mt-1 text-sm text-slate-500">
        {email ? <strong className="text-slate-700">{email}</strong> : 'This account'} doesn&apos;t have admin
        access. Ask an administrator to set <code className="text-xs">role: &apos;admin&apos;</code> on your user
        profile.
      </p>
      <Button variant="secondary" className="mt-6 w-full" onClick={() => signOut()}>
        Sign out
      </Button>
    </CenteredCard>
  );
}

export function SetupScreen({ missing }: { missing: string[] }) {
  return (
    <CenteredCard>
      <div className="mb-4 grid size-11 place-items-center rounded-full bg-amber-50 text-amber-600">
        <Settings className="size-6" aria-hidden />
      </div>
      <h1 className="text-xl font-semibold text-slate-900">Finish setup</h1>
      <p className="mt-1 text-sm text-slate-500">
        The Firebase web config is missing. Add these environment variables (see{' '}
        <code className="text-xs">.env.example</code>) and rebuild:
      </p>
      <ul className="mt-4 space-y-1 rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700">
        {missing.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </CenteredCard>
  );
}
