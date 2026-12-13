import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  notificationBody,
  notificationTitle,
  planNotifications,
  reminderDaysAhead,
} from './reminderPlan';
import type { Settings } from './settings';
import type { SavedWord } from './types';

const CHANNEL_ID = 'review-reminders';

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
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Review reminders',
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
  const count = settings.reminderTimes.length;
  if (count === 0) return true;
  if (!(await ensurePermission(askIfNeeded))) return false;

  const daysAhead = reminderDaysAhead(Platform.OS, count);
  for (const { date, dueCount, firstWord } of planNotifications(words, settings, new Date(), daysAhead)) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: notificationTitle(dueCount),
        body: notificationBody(firstWord, dueCount),
        data: { screen: 'Review' },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
    });
  }
  return true;
}

/**
 * Replace the scheduled notifications with one at each reminder time on days
 * that have words due. Only asks for permission when `askIfNeeded` is set.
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
