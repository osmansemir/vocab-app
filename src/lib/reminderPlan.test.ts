import { dayKey } from './dates';
import { planReminders, reminderBody } from './reminderPlan';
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
