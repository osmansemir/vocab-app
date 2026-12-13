import { colors, contrastRatio } from './theme';

describe('contrastRatio', () => {
  it('follows the WCAG formula', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
  });
});

describe('palette', () => {
  // Every text colour on every background it is used on must meet WCAG AA for body text.
  const pairs: [keyof typeof colors, keyof typeof colors][] = [
    ['text', 'background'],
    ['text', 'card'],
    ['muted', 'background'],
    ['muted', 'card'],
    ['primary', 'card'],
    ['primary', 'background'],
    ['onPrimary', 'primary'],
    ['onGold', 'gold'],
    ['goldDeep', 'card'],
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
