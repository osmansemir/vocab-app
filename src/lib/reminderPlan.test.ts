import { dayKey } from './dates';
import {
  notificationBody,
  notificationTitle,
  planNotifications,
  planWordOfDay,
  reminderDaysAhead,
} from './reminderPlan';
import { wordForDay } from './wordLevels';

const at = (iso: string) => new Date(iso);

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

  it('counts every word due on or before each day', () => {
    const words = [entry('a', '2026-12-30'), entry('b', '2027-01-02'), entry('c', '2027-01-02'), entry('d', '2027-01-09')];
    const plan = planNotifications(words, settings([[20, 0]]), at('2027-01-01T09:00:00'), 3);
    expect(plan.map((p) => p.dueCount)).toEqual([1, 3, 3]);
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

describe('planWordOfDay', () => {
  const settings = { wordOfDayTime: { hour: 9, minute: 0 }, wordLevels: ['C1' as const] };
  const none = new Set<string>();

  it('plans nothing when turned off', () => {
    expect(planWordOfDay([], { ...settings, wordOfDayTime: null }, null, at('2027-01-01T08:00:00'), 5)).toEqual([]);
  });

  it('names the word the app will show each day, even with no saved words', () => {
    const plan = planWordOfDay([], settings, null, at('2027-01-01T08:00:00'), 2);
    expect(plan).toEqual([
      { date: new Date(2027, 0, 1, 9, 0), ...wordForDay('2027-01-01', ['C1'], none) },
      { date: new Date(2027, 0, 2, 9, 0), ...wordForDay('2027-01-02', ['C1'], none) },
    ]);
  });

  it('starts tomorrow once the time has passed', () => {
    const plan = planWordOfDay([], settings, null, at('2027-01-01T09:00:00'), 2);
    expect(plan.map((p) => dayKey(p.date))).toEqual(['2027-01-02']);
  });

  it('uses a shuffled word for today only', () => {
    const pick = { day: '2027-01-01', word: 'candid', level: 'C1' as const };
    const plan = planWordOfDay([], settings, pick, at('2027-01-01T08:00:00'), 2);
    expect(plan.map((p) => p.word)).toEqual(['candid', wordForDay('2027-01-02', ['C1'], none).word]);
  });

  it('skips saved words', () => {
    const { word } = wordForDay('2027-01-01', ['C1'], none);
    const [first] = planWordOfDay([{ id: word }], settings, null, at('2027-01-01T08:00:00'), 1);
    expect(first.word).not.toBe(word);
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
