import { addDays, dayKey } from './dates';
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
