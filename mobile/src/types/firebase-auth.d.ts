// @firebase/auth ships getReactNativePersistence only in its React Native build. Metro resolves that
// build at runtime via the "react-native" export condition, but TypeScript picks the generic typings
// first, so declare the export here.
import type { Persistence } from '@firebase/auth';

declare module '@firebase/auth' {
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
