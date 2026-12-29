import type { WordEntry } from './types';
import { WORD_LEVELS, type WordLevel } from './wordLevels';

export type WordOfDay = {
  /** Local calendar day it was picked for, as YYYY-MM-DD. */
  day: string;
  word: string;
  level: WordLevel;
  /** Its dictionary entry, once looked up. */
  entry?: WordEntry;
};

/** Whether a pick still stands: made today, from a level that's still chosen. */
export function isCurrent(pick: WordOfDay | null, day: string, levels: WordLevel[]): pick is WordOfDay {
  return pick !== null && pick.day === day && levels.includes(pick.level);
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Read a stored pick. Null if it's unreadable, so a new one is made. */
export function parseWordOfDay(raw: unknown): WordOfDay | null {
  if (!isRecord(raw) || typeof raw.day !== 'string' || typeof raw.word !== 'string') return null;
  const level = WORD_LEVELS.find((l) => l === raw.level);
  if (!level) return null;
  const pick = { day: raw.day, word: raw.word, level };
  // The entry was saved by this app, so its shape only needs a light check.
  const hasEntry = isRecord(raw.entry) && Array.isArray(raw.entry.senses);
  return hasEntry ? { ...pick, entry: raw.entry as WordEntry } : pick;
}
