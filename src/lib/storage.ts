import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, migrateLegacyReminder, parseSettings, type Settings } from './settings';
import type { ReminderSettings, SavedWord } from './types';

const WORDS_KEY = 'vocab.words.v1';
const REMINDER_KEY = 'vocab.reminder.v1';
const SETTINGS_KEY = 'vocab.settings.v1';

export const DEFAULT_REMINDER: ReminderSettings = { enabled: true, hour: 20, minute: 0 };

export async function loadWords(): Promise<SavedWord[]> {
  const raw = await AsyncStorage.getItem(WORDS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedWord[]) : [];
  } catch {
    return [];
  }
}

export async function saveWords(words: SavedWord[]): Promise<void> {
  await AsyncStorage.setItem(WORDS_KEY, JSON.stringify(words));
}

export async function loadReminder(): Promise<ReminderSettings> {
  const raw = await AsyncStorage.getItem(REMINDER_KEY);
  if (!raw) return DEFAULT_REMINDER;
  try {
    return { ...DEFAULT_REMINDER, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_REMINDER;
  }
}

export async function saveReminder(settings: ReminderSettings): Promise<void> {
  await AsyncStorage.setItem(REMINDER_KEY, JSON.stringify(settings));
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
