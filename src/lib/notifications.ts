import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  notificationBody,
  notificationTitle,
  planNotifications,
  planWordOfDay,
  reminderDaysAhead,
} from './reminderPlan';
import type { Settings } from './settings';
import { loadWordOfDay } from './storage';
import type { SavedWord } from './types';

// Separate channels, so each kind can be silenced in the phone's settings.
const REVIEW_CHANNEL_ID = 'review-reminders';
const WORD_OF_DAY_CHANNEL_ID = 'word-of-the-day';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensurePermission(askIfNeeded: boolean): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REVIEW_CHANNEL_ID, {
      name: 'Review reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.setNotificationChannelAsync(WORD_OF_DAY_CHANNEL_ID, {
      name: 'Word of the day',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !askIfNeeded) return current.granted;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}


// One reschedule at a time, so two quick changes can't leave duplicates behind.
let queue: Promise<unknown> = Promise.resolve();


async function scheduleNotifications(
  settings: Settings,
  words: SavedWord[],
  askIfNeeded: boolean,
): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const count = settings.reminderTimes.length + (settings.wordOfDayTime ? 1 : 0);
  if (count === 0) return true;
  if (!(await ensurePermission(askIfNeeded))) return false;

  const now = new Date();
  const daysAhead = reminderDaysAhead(Platform.OS, count);
  for (const { date, dueCount, firstWord } of planNotifications(words, settings, now, daysAhead)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: notificationTitle(dueCount),
        body: notificationBody(firstWord, dueCount),
        data: { screen: 'Review' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: REVIEW_CHANNEL_ID },
    });
  }

  const todaysPick = await loadWordOfDay().catch(() => null);
  for (const { date, word, level } of planWordOfDay(words, settings, todaysPick, now, daysAhead)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `✨ Word of the day: ${word}`,
        body: `Level ${level} · Tap to see what it means`,
        data: { screen: 'WordDetail', word },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: WORD_OF_DAY_CHANNEL_ID },
    });
  }
  return true;
}

/**
 * Replace the scheduled notifications: one at each review reminder time on days
 * that have words due, and one a day for the word of the day if that's on. Only asks for permission when `askIfNeeded` is set.
 * Returns false if the phone doesn't allow notifications.
 */
export function applyReminders(
  settings: Settings,
  words: SavedWord[],
  { askIfNeeded = false } = {},
): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(false);
  const run = queue.then(() => scheduleNotifications(settings, words, askIfNeeded));
  queue = run.catch(() => {});
  return run;
}

export function formatTime(hour: number, minute: number): string {
  const suffix = hour < 12 ? 'AM' : 'PM';
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, '0')} ${suffix}`;
}
