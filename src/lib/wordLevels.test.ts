import { randomWord, toggleLevel, WORD_LEVELS, wordCount, wordForDay } from './wordLevels';

describe('toggleLevel', () => {
  it('adds and removes levels, keeping them in order', () => {
    expect(toggleLevel(['B2'], 'A1')).toEqual(['A1', 'B2']);
    expect(toggleLevel(['A1', 'B2'], 'A1')).toEqual(['B2']);
  });

  it('keeps the last level', () => {
    expect(toggleLevel(['C1'], 'C1')).toEqual(['C1']);
  });
});

describe('wordForDay', () => {
  const none = new Set<string>();

  it('gives the same word all day and different ones on other days', () => {
    expect(wordForDay('2027-01-01', WORD_LEVELS, none)).toEqual(wordForDay('2027-01-01', WORD_LEVELS, none));
    const days = Array.from({ length: 28 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`);
    expect(new Set(days.map((day) => wordForDay(day, WORD_LEVELS, none).word)).size).toBeGreaterThan(25);
  });

  it('stays within the chosen levels', () => {
    expect(wordForDay('2027-01-01', ['C2'], none).level).toBe('C2');
  });

  it('moves on from saved words, but still gives one when all are saved', () => {
    const { word } = wordForDay('2027-01-01', ['C1'], none);
    expect(wordForDay('2027-01-01', ['C1'], new Set([word])).word).not.toBe(word);
    const everything = { has: () => true } as unknown as Set<string>;
    expect(wordForDay('2027-01-01', ['C1'], everything).word).toBe(word);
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
