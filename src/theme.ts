import type { ThemeSetting } from './lib/settings';

/** Vocahoarder palettes, taken from the logo. The only place colours are defined. */
const navy = '#0F2B5B';
const chestBlue = '#1E4C9A';
const gold = '#FFB800';
const goldDeep = '#9A5B00';
const red = '#C62828';
const green = '#2F7A08';

const light = {
  text: navy,
  muted: '#5B6478',
  background: '#FBF6EA',
  card: '#FFFFFF',
  border: '#E7DFCC',
  primary: chestBlue,
  primarySoft: '#E6EDF8',
  onPrimary: '#FFFFFF',
  gold,
  goldDeep,
  onGold: navy,
  danger: red,
  again: red,
  hard: goldDeep,
  good: green,
  easy: chestBlue,
};

export type Colors = typeof light;
export type Scheme = 'light' | 'dark';

const midnight = '#0B1730';
const skyBlue = '#8DB4F5';
const paleGold = '#FFC94D';
const softRed = '#FF9A94';

const dark: Colors = {
  text: '#F3EFE4',
  muted: '#A9B4C8',
  background: midnight,
  card: '#15264A',
  border: '#3A5288',
  primary: skyBlue,
  primarySoft: '#1E3563',
  onPrimary: midnight,
  gold,
  goldDeep: paleGold,
  onGold: navy,
  danger: softRed,
  again: softRed,
  hard: paleGold,
  good: '#8FD16A',
  easy: skyBlue,
};

export const palettes: Record<Scheme, Colors> = { light, dark };

/** Which palette to show, given the setting and what the phone is using. */
export function resolveScheme(setting: ThemeSetting, system: string | null | undefined): Scheme {
  if (setting !== 'system') return setting;
  return system === 'dark' ? 'dark' : 'light';
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 12, lg: 16 };

export const fontSize = { display: 36, title: 24, heading: 18, body: 16, small: 14, caption: 12 };

/** Fredoka, for titles, headings, the word on cards, big numbers and buttons. Body text uses the system font. */
export const fonts = { display: 'Fredoka_700Bold', displaySemi: 'Fredoka_600SemiBold' } as const;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two `#RRGGBB` colours, from 1 to 21. */
export function contrastRatio(foreground: string, background: string): number {
  const [hi, lo] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}
