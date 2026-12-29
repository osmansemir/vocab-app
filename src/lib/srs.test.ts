import { dayKey } from './dates';
import {
  dueWords,
  hoardedMessage,
  isDue,
  MIN_EASE,
  newSrsState,
  previewInterval,
  reviewedToday,
  review,
  sessionPrompt,
  sessionQueue,
  titleLines,
  type Grade,
} from './srs';
import type { SavedWord, SrsState } from './types';

const day = (iso: string) => new Date(`${iso}T10:00:00`);

function runGrades(grades: Grade[], start = day('2027-01-01')) {
  let state = newSrsState(start);
  let now = start;
  const intervals: number[] = [];
  for (const g of grades) {
    state = review(state, g, now);
    intervals.push(state.intervalDays);
    now = new Date(now.getTime() + state.intervalDays * 86_400_000);
  }
  return { state, intervals };
}

describe('reviewCount', () => {
  it('counts every review, including forgotten ones', () => {
    expect(runGrades(['good', 'again', 'hard', 'easy']).state.reviewCount).toBe(4);
  });

  it('starts from zero for words saved before reviews were counted', () => {
    const { reviewCount: _, ...old } = newSrsState(day('2027-01-01'));
    expect(review(old, 'good', day('2027-01-01')).reviewCount).toBe(1);
  });
});

describe('newSrsState', () => {
  it('is due the same day it is saved', () => {
    const s = newSrsState(day('2027-03-05'));
    expect(s.dueDate).toBe('2027-03-05');
    expect(s.repetitions).toBe(0);
    expect(s.ease).toBe(2.5);
  });
});

describe('review', () => {
  it('follows the SM-2 steps of 1 day, 6 days, then interval x ease for "good"', () => {
    const { intervals, state } = runGrades(['good', 'good', 'good', 'good']);
    expect(intervals[0]).toBe(1);
    expect(intervals[1]).toBe(6);
    // Ease stays at 2.5 for "good" (quality 4), so 6 * 2.5 = 15, then 15 * 2.5 = 38.
    expect(intervals[2]).toBe(15);
    expect(intervals[3]).toBe(38);
    expect(state.ease).toBe(2.5);
    expect(state.repetitions).toBe(4);
  });

  it('sets the due date from the review day', () => {
    const s = review(newSrsState(day('2027-01-30')), 'good', day('2027-01-30'));
    expect(s.dueDate).toBe('2027-01-31');
    const s2 = review(s, 'good', day('2027-01-31'));
    expect(s2.dueDate).toBe('2027-02-06');
  });

  it('"again" resets progress, brings the word back tomorrow and lowers ease', () => {
    const { state } = runGrades(['good', 'good', 'good']);
    const failed = review(state, 'again', day('2027-06-01'));
    expect(failed.repetitions).toBe(0);
    expect(failed.intervalDays).toBe(1);
    expect(failed.dueDate).toBe('2027-06-02');
    expect(failed.lapses).toBe(1);
    expect(failed.ease).toBeLessThan(state.ease);
  });

  it('"easy" grows intervals faster than "good", and "hard" slower', () => {
    const good = runGrades(['good', 'good', 'good']).intervals[2];
    const easy = runGrades(['easy', 'easy', 'easy']).intervals[2];
    const hard = runGrades(['hard', 'hard', 'hard']).intervals[2];
    expect(easy).toBeGreaterThan(good);
    expect(hard).toBeLessThan(good);
  });

  it('never lets ease fall below the minimum', () => {
    const { state } = runGrades(Array<Grade>(20).fill('again'));
    expect(state.ease).toBe(MIN_EASE);
    expect(state.lapses).toBe(20);
  });

  it('always moves a passed card forward by at least one day', () => {
    const low: SrsState = { repetitions: 5, intervalDays: 1, ease: MIN_EASE, dueDate: '2027-01-01', lapses: 3 };
    expect(previewInterval(low, 'hard')).toBeGreaterThanOrEqual(2);
  });

  it('caps intervals at three years', () => {
    const { intervals } = runGrades(Array<Grade>(15).fill('easy'));
    expect(Math.max(...intervals)).toBeLessThanOrEqual(365 * 3);
  });

  it('previewInterval matches what review then does', () => {
    const s = runGrades(['good', 'hard']).state;
    for (const g of ['again', 'hard', 'good', 'easy'] as Grade[]) {
      expect(review(s, g, day('2027-05-05')).intervalDays).toBe(previewInterval(s, g));
    }
  });
});

describe('pace', () => {
  const at = (repetitions: number, intervalDays: number, ease = 2.5): SrsState => ({
    repetitions,
    intervalDays,
    ease,
    dueDate: '2027-01-01',
    lapses: 0,
  });

  it('leaves the first pass at 1 day for every pace', () => {
    expect(previewInterval(at(0, 0), 'good', 'relaxed')).toBe(1);
    expect(previewInterval(at(0, 0), 'good', 'intensive')).toBe(1);
  });

  it('scales the second pass: relaxed 8 days, intensive 5', () => {
    expect(previewInterval(at(1, 1), 'good', 'relaxed')).toBe(8);
    expect(previewInterval(at(1, 1), 'good', 'intensive')).toBe(5);
  });

  it('keeps "again" at 1 day for every pace', () => {
    for (const pace of ['relaxed', 'normal', 'intensive'] as const) {
      expect(previewInterval(at(4, 30), 'again', pace)).toBe(1);
    }
  });

  it('still moves an intensive pass at least a day past the last gap', () => {
    expect(previewInterval(at(3, 2, 1.3), 'hard', 'intensive')).toBe(3);
  });

  it('never lets a relaxed interval pass three years', () => {
    expect(previewInterval(at(5, 1000), 'easy', 'relaxed')).toBe(1095);
  });

  it('review uses the same paced interval as previewInterval', () => {
    const s = at(2, 6);
    expect(review(s, 'good', day('2027-05-05'), 'relaxed').intervalDays).toBe(
      previewInterval(s, 'good', 'relaxed'),
    );
    expect(review(s, 'good', day('2027-05-05'), 'relaxed').intervalDays).toBe(19);
  });
});

describe('due words', () => {
  const word = (id: string, dueDate: string, savedAt = '2027-01-01T00:00:00Z'): SavedWord => ({
    id,
    word: id,
    senses: [],
    savedAt,
    srs: { repetitions: 1, intervalDays: 1, ease: 2.5, dueDate, lapses: 0 },
  });

  it('counts words due today or earlier, by local day', () => {
    const now = day('2027-02-10');
    expect(dayKey(now)).toBe('2027-02-10');
    expect(isDue(word('a', '2027-02-10'), now)).toBe(true);
    expect(isDue(word('b', '2027-02-01'), now)).toBe(true);
    expect(isDue(word('c', '2027-02-11'), now)).toBe(false);
  });

  it('puts the most overdue words first', () => {
    const now = day('2027-02-10');
    const list = [word('late', '2027-02-09'), word('later', '2027-02-01'), word('future', '2027-03-01')];
    expect(dueWords(list, now).map((w) => w.id)).toEqual(['later', 'late']);
  });

  it('starts a session with at most the session limit, in due order', () => {
    const now = day('2027-02-10');
    const list = ['e', 'd', 'c', 'b', 'a'].map((id, i) => word(id, `2027-02-0${i + 1}`));
    expect(sessionQueue(list, now, 3)).toEqual(['e', 'd', 'c']);
    expect(sessionQueue(list, now, null)).toEqual(['e', 'd', 'c', 'b', 'a']);
  });

  it('describes the next session with the card limit applied', () => {
    expect(sessionPrompt(30, 10)).toBe('10 of 30 words to review');
    expect(sessionPrompt(5, null)).toBe('5 words to review');
    expect(sessionPrompt(5, 10)).toBe('5 words to review');
    expect(sessionPrompt(1, null)).toBe('1 word to review');
  });
});

describe('hoardedMessage', () => {
  it('counts the words reviewed today, singular for one', () => {
    expect(hoardedMessage(12)).toBe('12 words hoarded today');
    expect(hoardedMessage(1)).toBe('1 word hoarded today');
  });
});

describe('reviewedToday', () => {
  const reviewed = (id: string, lastReviewedAt?: string): SavedWord => ({
    id,
    word: id,
    senses: [],
    savedAt: '2027-01-01T00:00:00Z',
    srs: { repetitions: 1, intervalDays: 1, ease: 2.5, dueDate: '2027-02-11', lapses: 0, lastReviewedAt },
  });

  it('counts each word reviewed on the local day once, however often it was graded', () => {
    const now = day('2027-02-10');
    const words = [
      reviewed('a', new Date(2027, 1, 10, 8).toISOString()),
      reviewed('b', new Date(2027, 1, 10, 21).toISOString()),
      reviewed('c', new Date(2027, 1, 9, 23).toISOString()),
      reviewed('d'),
    ];
    expect(reviewedToday(words, now)).toBe(2);
  });
});

describe('titleLines', () => {
  it('keeps a single word on one line so it shrinks instead of breaking', () => {
    expect(titleLines('incomprehensibilities')).toBe(1);
    expect(titleLines('take off')).toBe(2);
  });
});
