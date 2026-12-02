'use client';

import type { ReactNode } from 'react';
import { AuthProvider, useAuthState } from '@/components/auth/AuthProvider';
import { LoadingScreen, LoginScreen, NotAuthorizedScreen, SetupScreen } from '@/components/auth/AuthScreens';
import { missingFirebaseEnv } from '@/lib/client/firebase';

function Gate({ children }: { children: ReactNode }) {
  const state = useAuthState();
  switch (state.status) {
    case 'loading':
      return <LoadingScreen />;
    case 'signed_out':
      return <LoginScreen />;
    case 'unauthorized':
      return <NotAuthorizedScreen email={state.email} />;
    case 'admin':
      return <>{children}</>;
  }
}

/** Renders children only for signed-in admins; otherwise setup, login or "not authorized". */
export function AuthGate({ children }: { children: ReactNode }) {
  if (missingFirebaseEnv.length > 0) return <SetupScreen missing={missingFirebaseEnv} />;
  return (
    <AuthProvider>
      <Gate>{children}</Gate>
    </AuthProvider>
  );
}
