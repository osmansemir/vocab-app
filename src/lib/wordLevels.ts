import cefrj from '../data/words-cefrj.json';
import octanove from '../data/words-octanove.json';

/** CEFR learner levels, from beginner to mastery. */
export type WordLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const WORD_LEVELS: WordLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const WORDS: Record<WordLevel, string[]> = { ...cefrj, ...octanove };

export function wordCount(levels: WordLevel[]): number {
  return levels.reduce((sum, level) => sum + WORDS[level].length, 0);
}

/** Add or remove a level, in order. The last one stays, so there's always a word to show. */
export function toggleLevel(levels: WordLevel[], level: WordLevel): WordLevel[] {
  const next = WORD_LEVELS.filter((l) => (l === level ? !levels.includes(l) : levels.includes(l)));
  return next.length > 0 ? next : levels;
}

/**
 * A random word from the chosen levels that isn't in `skip`. If that rules out
 * every word, any word from those levels will do.
 */
export function randomWord(
  levels: WordLevel[],
  skip: Set<string>,
  random: () => number = Math.random,
): { word: string; level: WordLevel } {
  const all = levels.flatMap((level) => WORDS[level].map((word) => ({ word, level })));
  const fresh = all.filter(({ word }) => !skip.has(word));
  const pool = fresh.length > 0 ? fresh : all;
  return pool[Math.floor(random() * pool.length)];
}
