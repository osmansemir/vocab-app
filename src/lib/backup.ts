import { dayKey } from './dates';
import { MAX_INTERVAL_DAYS, MIN_EASE } from './srs';
import type { SavedWord, Sense, SrsState } from './types';
import { wordId } from './wordId';

const APP = 'vocahoarder';
/** Raise this when the format changes in a way older versions can't read. */
const FORMAT_VERSION = 1;

export type ParsedBackup =
  /** `skipped` counts words in the file that couldn't be read. */
  { ok: true; words: SavedWord[]; skipped: number } | { ok: false; error: string };

export type MergeResult = { words: SavedWord[]; added: number; updated: number };

export function createBackup(words: SavedWord[], now: Date): string {
  return JSON.stringify({ app: APP, version: FORMAT_VERSION, exportedAt: now.toISOString(), words }, null, 2);
}

export function backupFileName(now: Date): string {
  return `vocahoarder-${dayKey(now)}.json`;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

const isTimestamp = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

/** A real calendar day as YYYY-MM-DD (so not 2027-02-30). */
function isDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d)) === value;
}

function parseSense(raw: unknown): Sense | null {
  if (!isRecord(raw)) return null;
  const { partOfSpeech, definition, example, synonyms } = raw;
  if (typeof partOfSpeech !== 'string' || typeof definition !== 'string' || !Array.isArray(synonyms)) return null;
  return {
    partOfSpeech,
    definition,
    ...(typeof example === 'string' && { example }),
    synonyms: synonyms.filter((s): s is string => typeof s === 'string'),
  };
}

function parseSrs(raw: unknown): SrsState | null {
  if (!isRecord(raw)) return null;
  const { repetitions, intervalDays, ease, dueDate, lapses, reviewCount, lastReviewedAt } = raw;
  if (!isCount(repetitions) || !isCount(lapses) || !isDayKey(dueDate)) return null;
  if (!isCount(intervalDays) || intervalDays > MAX_INTERVAL_DAYS) return null;
  if (typeof ease !== 'number' || ease < MIN_EASE) return null;
  return {
    repetitions,
    intervalDays,
    ease,
    dueDate,
    lapses,
    ...(isCount(reviewCount) && { reviewCount }),
    ...(isTimestamp(lastReviewedAt) && { lastReviewedAt }),
  };
}

function parseWord(raw: unknown): SavedWord | null {
  if (!isRecord(raw)) return null;
  const { word, phonetic, senses, source, savedAt } = raw;
  if (typeof word !== 'string' || !wordId(word) || !Array.isArray(senses) || !isTimestamp(savedAt)) return null;
  const srs = parseSrs(raw.srs);
  if (!srs) return null;
  return {
    id: wordId(word),
    word,
    ...(typeof phonetic === 'string' && { phonetic }),
    senses: senses.map(parseSense).filter((s): s is Sense => s !== null),
    ...(source === 'wiktionary' && { source }),
    savedAt,
    srs,
  };
}

/** Read a backup file, checking everything, since it could be any file. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is damaged or isn’t a Vocahoarder backup.' };
  }
  if (!isRecord(raw) || raw.app !== APP) {
    return { ok: false, error: 'This file isn’t a Vocahoarder backup.' };
  }
  if (isCount(raw.version) && raw.version > FORMAT_VERSION) {
    return { ok: false, error: 'This backup was made by a newer version of the app. Update the app and try again.' };
  }
  if (raw.version !== FORMAT_VERSION || !Array.isArray(raw.words)) {
    return { ok: false, error: 'This backup is damaged.' };
  }
  const words = raw.words.map(parseWord).filter((w): w is SavedWord => w !== null);
  const skipped = raw.words.length - words.length;
  if (words.length === 0) {
    return { ok: false, error: skipped > 0 ? 'This backup is damaged.' : 'This backup has no words in it.' };
  }
  return { ok: true, words, skipped };
}

const reviewedAt = (word: SavedWord) => (word.srs.lastReviewedAt ? Date.parse(word.srs.lastReviewedAt) : 0);

/**
 * Add `imported` to `current` without removing anything. A word in both keeps
 * its most recently reviewed copy; on a tie, the current one. Newest first.
 */
export function mergeWords(current: SavedWord[], imported: SavedWord[]): MergeResult {
  const currentIds = new Set(current.map((w) => w.id));
  const merged = new Map(current.map((w) => [w.id, w]));
  const updatedIds = new Set<string>();
  for (const word of imported) {
    const existing = merged.get(word.id);
    if (existing && reviewedAt(word) <= reviewedAt(existing)) continue;
    merged.set(word.id, word);
    if (currentIds.has(word.id)) updatedIds.add(word.id);
  }
  return {
    words: [...merged.values()].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)),
    added: merged.size - currentIds.size,
    updated: updatedIds.size,
  };
}

const wordCount = (n: number) => `${n} ${n === 1 ? 'word' : 'words'}`;

/** What an import will do: "Add 42 new words and update 3?" */
export function importPrompt(added: number, updated: number, skipped: number): string {
  const add = `Add ${added} new ${added === 1 ? 'word' : 'words'}`;
  const question =
    added > 0 && updated > 0 ? `${add} and update ${updated}?` : added > 0 ? `${add}?` : `Update ${wordCount(updated)}?`;
  return skipped > 0 ? `${question} ${wordCount(skipped)} in the file can’t be read and will be skipped.` : question;
}
