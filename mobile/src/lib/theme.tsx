import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import type { Tone } from './format';

const light = {
  bg: '#F4F8FC',
  card: '#FFFFFF',
  text: '#0E1B2C',
  muted: '#5B6B80',
  border: '#E1E8F0',
  primary: '#0B6BCB',
  primarySoft: '#E3F0FC',
  accent: '#00A6A6',
  dealer: '#7A4CE0',
  dealerSoft: '#EFE8FD',
  success: '#16A34A',
  warning: '#D97706',
  danger: '#DC2626',
  info: '#0284C7',
  input: '#F7FAFD',
};

const dark: typeof light = {
  bg: '#0A1220',
  card: '#121C2D',
  text: '#E8EEF6',
  muted: '#93A3B8',
  border: '#1F2B3F',
  primary: '#4DA3FF',
  primarySoft: '#13294A',
  accent: '#2DD4BF',
  dealer: '#A78BFA',
  dealerSoft: '#2A1F4A',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#F87171',
  info: '#38BDF8',
  input: '#0F1828',
};

export type Colors = typeof light;
type Mode = 'system' | 'light' | 'dark';

interface ThemeValue {
  colors: Colors;
  isDark: boolean;
  mode: Mode;
  setMode: (mode: Mode) => void;
  tone: (tone: Tone) => string;
}

const ThemeContext = createContext<ThemeValue | null>(null);
const STORAGE_KEY = 'aquapure.theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<Mode>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((v) => v && setModeState(v as Mode));
  }, []);

  const value = useMemo<ThemeValue>(() => {
    const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';
    const colors = isDark ? dark : light;
    const toneMap: Record<Tone, string> = {
      primary: colors.primary,
      info: colors.info,
      success: colors.success,
      warning: colors.warning,
      danger: colors.danger,
      neutral: colors.muted,
    };
    return {
      colors,
      isDark,
      mode,
      setMode: (m) => {
        setModeState(m);
        AsyncStorage.setItem(STORAGE_KEY, m);
      },
      tone: (t) => toneMap[t],
    };
  }, [mode, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

export const radius = { sm: 8, md: 12, lg: 18, xl: 24 };
