import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReminderSettings, SavedWord } from './types';

const WORDS_KEY = 'vocab.words.v1';
const REMINDER_KEY = 'vocab.reminder.v1';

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
