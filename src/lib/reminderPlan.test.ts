import { dayKey } from './dates';
import {
  notificationBody,
  notificationTitle,
  planNotifications,
  planReminders,
  reminderBody,
  reminderDaysAhead,
} from './reminderPlan';
import type { ReminderSettings } from './types';

const at = (iso: string) => new Date(iso);
const word = (dueDate: string) => ({
  srs: { repetitions: 0, intervalDays: 0, ease: 2.5, dueDate, lapses: 0 },
});
const evening: ReminderSettings = { enabled: true, hour: 20, minute: 30 };

describe('planReminders', () => {
  it('plans nothing when the reminder is off or there are no words', () => {
    const now = at('2027-01-01T09:00:00');
    expect(planReminders([word('2027-01-01')], { ...evening, enabled: false }, now)).toEqual([]);
    expect(planReminders([], evening, now)).toEqual([]);
  });

  it('skips days before the first word is due', () => {
    const plan = planReminders([word('2027-01-04')], evening, at('2027-01-01T09:00:00'), 5);
    expect(plan.map((p) => dayKey(p.date))).toEqual(['2027-01-04', '2027-01-05']);
  });

  it('fires at the chosen hour and minute', () => {
    const [first] = planReminders([word('2027-01-01')], evening, at('2027-01-01T09:00:00'), 1);
    expect(first.date).toEqual(new Date(2027, 0, 1, 20, 30));
  });

  it("skips today once today's reminder time has passed", () => {
    const plan = planReminders([word('2027-01-01')], evening, at('2027-01-01T21:00:00'), 3);
    expect(plan.map((p) => dayKey(p.date))).toEqual(['2027-01-02', '2027-01-03']);
  });

  it('counts every word due on or before each day', () => {
    const words = [word('2026-12-30'), word('2027-01-02'), word('2027-01-02'), word('2027-01-09')];
    const plan = planReminders(words, evening, at('2027-01-01T09:00:00'), 3);
    expect(plan.map((p) => p.dueCount)).toEqual([1, 3, 3]);
  });
});

describe('reminderBody', () => {
  it('uses the singular for one word', () => {
    expect(reminderBody(1)).toMatch(/^1 word is ready/);
    expect(reminderBody(4)).toMatch(/^4 words are ready/);
  });
});

describe('planNotifications', () => {
  const entry = (name: string, dueDate: string) => ({
    word: name,
    savedAt: '2026-12-01T00:00:00Z',
    srs: { repetitions: 0, intervalDays: 0, ease: 2.5, dueDate, lapses: 0 },
  });
  const settings = (times: [number, number][], maxCardsPerSession: number | null = null) => ({
    reminderTimes: times.map(([hour, minute]) => ({ hour, minute })),
    maxCardsPerSession,
  });

  it('plans nothing with no reminder times or no words', () => {
    const now = at('2027-01-01T09:00:00');
    expect(planNotifications([entry('a', '2027-01-01')], settings([]), now, 5)).toEqual([]);
    expect(planNotifications([], settings([[20, 0]]), now, 5)).toEqual([]);
  });

  it('plans every reminder time on days with words due, skipping past times', () => {
    const plan = planNotifications(
      [entry('a', '2027-01-01')],
      settings([[8, 0], [20, 0]]),
      at('2027-01-01T09:00:00'),
      2,
    );
    expect(plan.map((p) => p.date)).toEqual([
      new Date(2027, 0, 1, 20, 0),
      new Date(2027, 0, 2, 8, 0),
      new Date(2027, 0, 2, 20, 0),
    ]);
  });

  it('skips days before the first word is due', () => {
    const plan = planNotifications([entry('a', '2027-01-04')], settings([[20, 30]]), at('2027-01-01T09:00:00'), 5);
    expect(plan.map((p) => dayKey(p.date))).toEqual(['2027-01-04', '2027-01-05']);
  });

  it('caps the count at the session limit', () => {
    const words = Array.from({ length: 30 }, (_, i) => entry(`w${i}`, '2027-01-01'));
    const [first] = planNotifications(words, settings([[20, 0]], 20), at('2027-01-01T09:00:00'), 1);
    expect(first.dueCount).toBe(20);
  });

  it('names the most overdue word first', () => {
    const words = [entry('beta', '2027-01-01'), entry('alpha', '2026-12-20')];
    const [first] = planNotifications(words, settings([[20, 0]]), at('2027-01-01T09:00:00'), 1);
    expect(first.firstWord).toBe('alpha');
    expect(first.dueCount).toBe(2);
  });
});

describe('reminderDaysAhead', () => {
  it('plans 30 days on Android and stays under 64 notifications elsewhere', () => {
    expect(reminderDaysAhead('android', 3)).toBe(30);
    expect(reminderDaysAhead('ios', 2)).toBe(30);
    expect(reminderDaysAhead('ios', 3)).toBe(20);
    expect(reminderDaysAhead('ios', 0)).toBe(30);
  });
});

describe('notification text', () => {
  it('gives the count in the title', () => {
    expect(notificationTitle(1)).toBe('📚 1 word to review');
    expect(notificationTitle(5)).toBe('📚 5 words to review');
  });

  it('names the first word and estimates about 20 seconds a card', () => {
    expect(notificationBody('ephemeral', 5)).toBe('Starting with “ephemeral” · about 2 min');
    expect(notificationBody('x', 1)).toBe('Starting with “x” · about 1 min');
  });
});
