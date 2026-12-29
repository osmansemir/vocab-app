import { randomWord, toggleLevel, WORD_LEVELS, wordCount } from './wordLevels';

describe('toggleLevel', () => {
  it('adds and removes levels, keeping them in order', () => {
    expect(toggleLevel(['B2'], 'A1')).toEqual(['A1', 'B2']);
    expect(toggleLevel(['A1', 'B2'], 'A1')).toEqual(['B2']);
  });

  it('keeps the last level', () => {
    expect(toggleLevel(['C1'], 'C1')).toEqual(['C1']);
  });
});

describe('randomWord', () => {
  it('has words for every level', () => {
    for (const level of WORD_LEVELS) expect(wordCount([level])).toBeGreaterThan(100);
  });

  it('draws from every chosen level and no other', () => {
    expect(randomWord(['A2', 'C2'], new Set(), () => 0).level).toBe('A2');
    expect(randomWord(['A2', 'C2'], new Set(), () => 0.9999).level).toBe('C2');
  });

  it('skips words already seen or saved', () => {
    const first = randomWord(['C1'], new Set(), () => 0);
    expect(randomWord(['C1'], new Set([first.word]), () => 0).word).not.toBe(first.word);
  });

  it('still gives a word when all are skipped', () => {
    const everything = { has: () => true } as unknown as Set<string>;
    expect(randomWord(['C1'], everything).level).toBe('C1');
  });
});
