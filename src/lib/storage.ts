import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, migrateLegacyReminder, parseSettings, type Settings } from './settings';
import type { SavedWord } from './types';

const WORDS_KEY = 'vocab.words.v1';
/** A copy of saved words that couldn't be read, kept so they can be rescued. */
const UNREADABLE_WORDS_KEY = 'vocab.words.unreadable';
/** The old single-reminder setting, read once to migrate it. */
const REMINDER_KEY = 'vocab.reminder.v1';
const SETTINGS_KEY = 'vocab.settings.v1';

export async function loadWords(): Promise<SavedWord[]> {
  const raw = await AsyncStorage.getItem(WORDS_KEY);
  if (!raw) return [];
  const parsed = parseJson(raw);
  if (Array.isArray(parsed)) return parsed as SavedWord[];
  // The next save overwrites WORDS_KEY, so set the unreadable data aside first.
  await keepUnreadableWords(raw).catch(() => {});
  return [];
}

/** Keeps only the first copy: later ones could hold far fewer words. */
async function keepUnreadableWords(raw: string): Promise<void> {
  if ((await AsyncStorage.getItem(UNREADABLE_WORDS_KEY)) !== null) return;
  await AsyncStorage.setItem(UNREADABLE_WORDS_KEY, raw);
}

export async function saveWords(words: SavedWord[]): Promise<void> {
  await AsyncStorage.setItem(WORDS_KEY, JSON.stringify(words));
}


function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Saved settings, else the old reminder setting migrated, else the defaults. */
export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  if (raw) return parseSettings(parseJson(raw));
  const legacy = await AsyncStorage.getItem(REMINDER_KEY);
  if (legacy) return migrateLegacyReminder(parseJson(legacy));
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: Settings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
