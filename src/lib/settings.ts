import { WORD_LEVELS, type WordLevel } from './wordLevels';

export type ReminderTime = { hour: number; minute: number };
export type Pace = 'relaxed' | 'normal' | 'intensive';
export type Pronunciation = 'en-US' | 'en-GB';

/** 'system' follows the phone's own light or dark mode. */
export type ThemeSetting = 'system' | 'light' | 'dark';

export type Settings = {
  /** Review reminders: up to 3 times a day, sorted. Empty means they're off. */
  reminderTimes: ReminderTime[];
  /** Most cards in one review session; null means no limit. */
  maxCardsPerSession: number | null;
  pace: Pace;
  pronunciation: Pronunciation;
  theme: ThemeSetting;
  /** Levels the word of the day comes from. Never empty. */
  wordLevels: WordLevel[];
  /** When to send the word of the day; null means never. */
  wordOfDayTime: ReminderTime | null;
};

export const MAX_REMINDERS = 3;
export const MAX_CARDS_OPTIONS = [null, 10, 20, 50] as const;
export const PACES: Pace[] = ['relaxed', 'normal', 'intensive'];
export const PRONUNCIATIONS: Pronunciation[] = ['en-US', 'en-GB'];
export const THEMES: ThemeSetting[] = ['system', 'light', 'dark'];

const DEFAULT_TIME: ReminderTime = { hour: 20, minute: 0 };

/** Suggested when the word of the day reminder is turned on. */
export const DEFAULT_WORD_OF_DAY_TIME: ReminderTime = { hour: 9, minute: 0 };

export const DEFAULT_SETTINGS: Settings = {
  reminderTimes: [DEFAULT_TIME],
  maxCardsPerSession: null,
  pace: 'normal',
  pronunciation: 'en-US',
  theme: 'system',
  wordLevels: WORD_LEVELS,
  wordOfDayTime: null,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isIntIn = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

function parseTime(value: unknown): ReminderTime | null {
  if (!isRecord(value) || !isIntIn(value.hour, 0, 23) || !isIntIn(value.minute, 0, 59)) return null;
  return { hour: value.hour, minute: value.minute };
}

const minutesOf = (t: ReminderTime) => t.hour * 60 + t.minute;

/** Remove duplicates, sort by time of day and keep at most 3. */
export function normalizeTimes(times: ReminderTime[]): ReminderTime[] {
  const unique = new Map(times.map((t) => [minutesOf(t), t]));
  return [...unique.values()].sort((a, b) => minutesOf(a) - minutesOf(b)).slice(0, MAX_REMINDERS);
}

function pick<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function parseLevels(value: unknown): WordLevel[] {
  const levels = Array.isArray(value) ? WORD_LEVELS.filter((level) => value.includes(level)) : [];
  return levels.length > 0 ? levels : DEFAULT_SETTINGS.wordLevels;
}

/** Read stored settings, replacing anything invalid with its default. */
export function parseSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return DEFAULT_SETTINGS;
  const times = Array.isArray(raw.reminderTimes)
    ? normalizeTimes(raw.reminderTimes.map(parseTime).filter((t): t is ReminderTime => t !== null))
    : DEFAULT_SETTINGS.reminderTimes;
  return {
    reminderTimes: times,
    maxCardsPerSession: pick(raw.maxCardsPerSession, MAX_CARDS_OPTIONS, DEFAULT_SETTINGS.maxCardsPerSession),
    pace: pick(raw.pace, PACES, DEFAULT_SETTINGS.pace),
    pronunciation: pick(raw.pronunciation, PRONUNCIATIONS, DEFAULT_SETTINGS.pronunciation),
    theme: pick(raw.theme, THEMES, DEFAULT_SETTINGS.theme),
    wordLevels: parseLevels(raw.wordLevels),
    wordOfDayTime: parseTime(raw.wordOfDayTime),
  };
}

/** Settings from the old single-reminder format `{ enabled, hour, minute }`. */
export function migrateLegacyReminder(raw: unknown): Settings {
  if (!isRecord(raw)) return DEFAULT_SETTINGS;
  const time = parseTime(raw) ?? DEFAULT_TIME;
  return { ...DEFAULT_SETTINGS, reminderTimes: raw.enabled === false ? [] : [time] };
}

/** A sensible time for a new reminder: 8 PM if free, else the first free whole hour. */
export function nextFreeTime(times: ReminderTime[]): ReminderTime | null {
  if (times.length >= MAX_REMINDERS) return null;
  const taken = new Set(times.map(minutesOf));
  if (!taken.has(minutesOf(DEFAULT_TIME))) return DEFAULT_TIME;
  for (let hour = 0; hour < 24; hour++) {
    if (!taken.has(hour * 60)) return { hour, minute: 0 };
  }
  return null;
}

/**
 * The list with reminder `index` moved to `time`, sorted. Null if another
 * reminder already has that time, so changing a time never drops a reminder.
 */
export function replaceTime(times: ReminderTime[], index: number, time: ReminderTime): ReminderTime[] | null {
  const clash = times.some((t, i) => i !== index && minutesOf(t) === minutesOf(time));
  if (clash) return null;
  return normalizeTimes(times.map((t, i) => (i === index ? time : t)));
}
