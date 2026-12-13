import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planReminders, reminderBody } from './reminderPlan';
import type { ReminderSettings, SavedWord } from './types';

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

async function scheduleReminders(
  settings: ReminderSettings,
  words: Pick<SavedWord, 'srs'>[],
  askIfNeeded: boolean,
): Promise<boolean> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.enabled) return true;
  if (!(await ensurePermission(askIfNeeded))) return false;

  for (const { date, dueCount } of planReminders(words, settings, new Date())) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Time for your words', body: reminderBody(dueCount) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
    });
  }
  return true;
}

// One reschedule at a time, so two quick changes can't leave duplicates behind.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Replace the scheduled reminders with one per day at the chosen time, on
 * days that have words due. Only asks for permission when `askIfNeeded` is set.
 * Returns false if the phone doesn't allow notifications.
 */
export function applyReminder(
  settings: ReminderSettings,
  words: Pick<SavedWord, 'srs'>[],
  { askIfNeeded = false } = {},
): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(false);
  const run = queue.then(() => scheduleReminders(settings, words, askIfNeeded));
  queue = run.catch(() => {});
  return run;
}

export function formatTime(hour: number, minute: number): string {
  const suffix = hour < 12 ? 'AM' : 'PM';
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, '0')} ${suffix}`;
}
