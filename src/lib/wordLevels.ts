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

type LevelWord = { word: string; level: WordLevel };

/** The word at `index` when the chosen levels are laid end to end. */
function wordAt(levels: WordLevel[], index: number): LevelWord {
  let rest = index;
  for (const level of levels) {
    if (rest < WORDS[level].length) return { word: WORDS[level][rest], level };
    rest -= WORDS[level].length;
  }
  throw new RangeError(`No word at ${index}`);
}

/** Spreads day keys evenly, so neighbouring days get unrelated words (FNV-1a, then mixed). */
function hashDay(day: string): number {
  let hash = 0x811c9dc5;
  for (const char of day) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/**
 * The word for a day, always the same for the same levels, so a notification
 * planned weeks ahead names the word the app will show. Moves on to the next
 * word while it's in `skip`.
 */
export function wordForDay(day: string, levels: WordLevel[], skip: Set<string>): LevelWord {
  const count = wordCount(levels);
  const start = hashDay(day) % count;
  for (let i = 0; i < count; i++) {
    const candidate = wordAt(levels, (start + i) % count);
    if (!skip.has(candidate.word)) return candidate;
  }
  return wordAt(levels, start);
}

/**
 * A random word from the chosen levels that isn't in `skip`. If that rules out
 * every word, any word from those levels will do.
 */
export function randomWord(
  levels: WordLevel[],
  skip: Set<string>,
  random: () => number = Math.random,
): LevelWord {
  const all = levels.flatMap((level) => WORDS[level].map((word) => ({ word, level })));
  const fresh = all.filter(({ word }) => !skip.has(word));
  const pool = fresh.length > 0 ? fresh : all;
  return pool[Math.floor(random() * pool.length)];
}
