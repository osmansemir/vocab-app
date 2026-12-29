import { contrastRatio, palettes, resolveScheme, type Colors } from './theme';

describe('contrastRatio', () => {
  it('follows the WCAG formula', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
  });
});

describe('resolveScheme', () => {
  it('follows the phone unless a theme is chosen', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
  });
});

describe.each(['light', 'dark'] as const)('%s palette', (scheme) => {
  const colors = palettes[scheme];
  // Every text colour on every background it is used on must meet WCAG AA for body text.
  const pairs: [keyof Colors, keyof Colors][] = [
    ['text', 'background'],
    ['text', 'card'],
    ['muted', 'background'],
    ['muted', 'card'],
    ['primary', 'card'],
    ['primary', 'background'],
    ['onPrimary', 'primary'],
    ['onGold', 'gold'],
    ['goldDeep', 'card'],
    ['goldDeep', 'background'],
    ['primary', 'primarySoft'],
    ['danger', 'primarySoft'],
    ['again', 'card'],
    ['hard', 'card'],
    ['good', 'card'],
    ['easy', 'card'],
    ['danger', 'card'],
  ];

  it.each(pairs)('%s on %s is at least 4.5:1', (fg, bg) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
