import { addDays, dayKey } from './dates';
import type { Settings } from './settings';
import { dueWords } from './srs';
import type { ReminderSettings, SavedWord } from './types';

/**
 * How many days ahead reminders are planned. iOS keeps at most 64 pending
 * local notifications, so stay well under that. The plan is rebuilt every time
 * the words change and on every app launch.
 */
export const REMINDER_DAYS_AHEAD = 30;

export type PlannedReminder = {
  /** When the notification fires. */
  date: Date;
  /** Words due on that day if nothing is reviewed before then. */
  dueCount: number;
};

/**
 * One reminder per day at the chosen time, skipping days with nothing due and
 * any time that has already passed today.
 */
export function planReminders(
  words: Pick<SavedWord, 'srs'>[],
  settings: ReminderSettings,
  now: Date,
  daysAhead = REMINDER_DAYS_AHEAD,
): PlannedReminder[] {
  if (!settings.enabled || words.length === 0) return [];

  const plan: PlannedReminder[] = [];
  for (let i = 0; i < daysAhead; i++) {
    const day = addDays(now, i);
    const date = new Date(day.getFullYear(), day.getMonth(), day.getDate(), settings.hour, settings.minute);
    if (date <= now) continue;

    const key = dayKey(day);
    const dueCount = words.filter((w) => w.srs.dueDate <= key).length;
    if (dueCount > 0) plan.push({ date, dueCount });
  }
  return plan;
}

export function reminderBody(dueCount: number): string {
  return dueCount === 1
    ? '1 word is ready to review. It takes about a minute.'
    : `${dueCount} words are ready to review. It takes about two minutes.`;
}

/** iOS keeps at most 64 pending local notifications; leave a little room. */
const IOS_NOTIFICATION_BUDGET = 60;
const SECONDS_PER_CARD = 20;

export type PlannedNotification = {
  /** When the notification fires. */
  date: Date;
  /** Cards on offer that day (capped by the session limit) if nothing is reviewed first. */
  dueCount: number;
  /** The first card the review would show that day. */
  firstWord: string;
};

/**
 * A notification at each reminder time on each day ahead that has words due,
 * skipping times already past. Rebuilt whenever words or settings change, so
 * a later reminder drops out once you've done your review.
 */
export function planNotifications(
  words: Pick<SavedWord, 'srs' | 'savedAt' | 'word'>[],
  settings: Pick<Settings, 'reminderTimes' | 'maxCardsPerSession'>,
  now: Date,
  daysAhead: number,
): PlannedNotification[] {
  const plan: PlannedNotification[] = [];
  if (words.length === 0) return plan;

  for (let i = 0; i < daysAhead; i++) {
    const day = addDays(now, i);
    // dueWords compares by local day, so any time on `day` gives that day's list.
    const due = dueWords(words, day);
    if (due.length === 0) continue;
    const dueCount = Math.min(due.length, settings.maxCardsPerSession ?? Infinity);

    for (const { hour, minute } of settings.reminderTimes) {
      const date = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
      if (date > now) plan.push({ date, dueCount, firstWord: due[0].word });
    }
  }
  return plan;
}

/** Days of notifications to plan for this platform and number of reminders a day. */
export function reminderDaysAhead(platform: string, reminderCount: number): number {
  if (platform === 'android' || reminderCount === 0) return REMINDER_DAYS_AHEAD;
  return Math.min(REMINDER_DAYS_AHEAD, Math.floor(IOS_NOTIFICATION_BUDGET / reminderCount));
}

export function notificationTitle(count: number): string {
  return `📚 ${count} ${count === 1 ? 'word' : 'words'} to review`;
}

export function notificationBody(firstWord: string, count: number): string {
  const minutes = Math.max(1, Math.ceil((count * SECONDS_PER_CARD) / 60));
  return `Starting with “${firstWord}” · about ${minutes} min`;
}
