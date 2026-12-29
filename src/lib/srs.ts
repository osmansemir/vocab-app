import { addDays, dayKey } from './dates';
import type { Pace } from './settings';
import type { SavedWord, SrsState } from './types';

/**
 * Spaced repetition based on SM-2 (the SuperMemo 2 algorithm used by Anki).
 * Each review is graded with one of four buttons; the grade moves the
 * ease factor and sets how many days until the word comes back.
 */
export type Grade = 'again' | 'hard' | 'good' | 'easy';

export const GRADES: Grade[] = ['again', 'hard', 'good', 'easy'];

/** SM-2 quality score (0-5) for each button. */
const QUALITY: Record<Grade, number> = { again: 1, hard: 3, good: 4, easy: 5 };

export const MIN_EASE = 1.3;
export const START_EASE = 2.5;
export const MAX_INTERVAL_DAYS = 365 * 3;

/** How much longer (or shorter) each pace makes a passing interval. */
export const PACE_FACTOR: Record<Pace, number> = { relaxed: 1.25, normal: 1, intensive: 0.8 };

/** A newly saved word is due the same day, so you review it while it's fresh. */
export function newSrsState(now: Date): SrsState {
  return {
    repetitions: 0,
    intervalDays: 0,
    ease: START_EASE,
    dueDate: dayKey(now),
    lapses: 0,
    reviewCount: 0,
  };
}

function nextEase(ease: number, quality: number): number {
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  return Math.max(MIN_EASE, Math.round((ease + delta) * 100) / 100);
}

/** The interval (in days) that a grade would give, without changing anything. */
export function previewInterval(state: SrsState, grade: Grade, pace: Pace = 'normal'): number {
  if (grade === 'again') return 1;

  const { repetitions, intervalDays, ease } = state;
  const paced = (days: number) => Math.max(1, Math.round(days * PACE_FACTOR[pace]));
  let days: number;
  if (repetitions === 0) {
    days = paced(grade === 'easy' ? 4 : 1);
  } else if (repetitions === 1) {
    days = paced(grade === 'easy' ? 8 : grade === 'hard' ? 3 : 6);
  } else {
    const base = Math.max(1, intervalDays);
    const factor = grade === 'hard' ? 1.2 : grade === 'easy' ? ease * 1.3 : ease;
    days = paced(base * factor);
    // Always move forward by at least a day on a pass.
    days = Math.max(days, base + 1);
  }
  return Math.min(days, MAX_INTERVAL_DAYS);
}

export function review(state: SrsState, grade: Grade, now: Date, pace: Pace = 'normal'): SrsState {
  const quality = QUALITY[grade];
  const intervalDays = previewInterval(state, grade, pace);
  const passed = grade !== 'again';

  return {
    repetitions: passed ? state.repetitions + 1 : 0,
    intervalDays,
    ease: nextEase(state.ease, quality),
    dueDate: dayKey(addDays(now, intervalDays)),
    lapses: passed ? state.lapses : state.lapses + 1,
    reviewCount: (state.reviewCount ?? 0) + 1,
    lastReviewedAt: now.toISOString(),
  };
}

export function isDue(word: Pick<SavedWord, 'srs'>, now: Date): boolean {
  return word.srs.dueDate <= dayKey(now);
}

/** Words due today or earlier, most overdue first, then oldest saved first. */
export function dueWords<T extends Pick<SavedWord, 'srs' | 'savedAt'>>(words: T[], now: Date): T[] {
  return words
    .filter((w) => isDue(w, now))
    .sort(
      (a, b) =>
        a.srs.dueDate.localeCompare(b.srs.dueDate) || a.savedAt.localeCompare(b.savedAt),
    );
}

/** Ids for a review session: the due words in order, at most `max` of them. */
export function sessionQueue(words: SavedWord[], now: Date, max: number | null): string[] {
  const ids = dueWords(words, now).map((w) => w.id);
  return max === null ? ids : ids.slice(0, max);
}

/** "10 of 30 words to review" when the card limit applies, else "30 words to review". */
export function sessionPrompt(dueCount: number, max: number | null): string {
  const size = max === null ? dueCount : Math.min(dueCount, max);
  const noun = dueCount === 1 ? 'word' : 'words';
  return size < dueCount ? `${size} of ${dueCount} ${noun} to review` : `${dueCount} ${noun} to review`;
}

/** The caught-up title after a session: "12 words hoarded today". */
export function hoardedMessage(count: number): string {
  return `${count} ${count === 1 ? 'word' : 'words'} hoarded today`;
}

/** How many words were reviewed on `now`'s local day, each counted once. */
export function reviewedToday(words: Pick<SavedWord, 'srs'>[], now: Date): number {
  const today = dayKey(now);
  return words.filter((w) => w.srs.lastReviewedAt && dayKey(new Date(w.srs.lastReviewedAt)) === today).length;
}

/**
 * Lines allowed for a word shown as a big title. A single word gets one line,
 * so it shrinks to fit rather than breaking mid-word; a phrase may wrap.
 */
export function titleLines(word: string): number {
  return word.trim().includes(' ') ? 2 : 1;
}
