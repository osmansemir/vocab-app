import * as SystemUI from 'expo-system-ui';
import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { palettes, resolveScheme, type Colors, type Scheme } from '../theme';
import { useWords } from './WordsContext';

type Theme = { scheme: Scheme; colors: Colors };

const ThemeContext = createContext<Theme | null>(null);

/** Applies the theme setting. Must be inside WordsProvider, which loads it. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { settings, settingsLoaded } = useWords();
  const system = useColorScheme();
  const scheme = resolveScheme(settings.theme, system);

  // Make the phone's own pop-ups and time picker match.
  useEffect(() => {
    if (settingsLoaded) Appearance.setColorScheme(settings.theme === 'system' ? 'auto' : settings.theme);
  }, [settingsLoaded, settings.theme]);

  // The window behind the app, which can show while the keyboard opens.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palettes[scheme].background).catch(() => {});
  }, [scheme]);

  const value = useMemo<Theme>(() => ({ scheme, colors: palettes[scheme] }), [scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider');
  return theme;
}

/** Builds a style sheet per palette, once, and returns a hook that picks the current one. */
export function themedStyles<T>(make: (colors: Colors) => T): () => T {
  const sheets: Record<Scheme, T> = { light: make(palettes.light), dark: make(palettes.dark) };
  return () => sheets[useTheme().scheme];
}
