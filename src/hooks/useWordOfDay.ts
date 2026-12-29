import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useWords } from '../context/WordsContext';
import { dayKey } from '../lib/dates';
import { lookUpWord, WordNotFoundError } from '../lib/dictionary';
import { loadWordOfDay, saveWordOfDay } from '../lib/storage';
import { randomWord, wordForDay } from '../lib/wordLevels';
import { isCurrent, type WordOfDay } from '../lib/wordOfDay';

/** Today's word, its definition once known, and a way to swap it for another. */
export function useWordOfDay() {
  const { ready, words, settings, getWord, replanReminders } = useWords();
  const levels = settings.wordLevels;
  const isFocused = useIsFocused();
  const [stored, setStored] = useState<{ pick: WordOfDay | null } | null>(null);
  const [today, setToday] = useState(() => dayKey(new Date()));
  // Goes up each time the screen or app is opened, to retry a failed lookup.
  const [visit, setVisit] = useState(0);
  const [lookupError, setLookupError] = useState<'notFound' | 'unavailable' | null>(null);

  useEffect(() => {
    loadWordOfDay()
      .catch(() => null)
      .then((pick) => setStored({ pick }));
  }, []);

  const refresh = useCallback(() => {
    setToday(dayKey(new Date()));
    setVisit((n) => n + 1);
  }, []);
  useEffect(() => {
    if (!isFocused) return;
    refresh();
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => subscription.remove();
  }, [isFocused, refresh]);

  const change = useCallback((pick: WordOfDay) => {
    setStored({ pick });
    setLookupError(null);
    return saveWordOfDay(pick).catch(() => {});
  }, []);

  const pick = stored?.pick ?? null;

  const shuffle = useCallback(() => {
    const skip = new Set(words.map((w) => w.id));
    if (pick) skip.add(pick.word);
    const day = dayKey(new Date());
    setToday(day);
    // Reminders read the stored word, so replan them once it's saved.
    change({ day, ...randomWord(levels, skip) }).then(replanReminders);
  }, [words, pick, levels, change, replanReminders]);

  const current = isCurrent(pick, today, levels) ? pick : null;
  useEffect(() => {
    if (!ready || !stored || current) return;
    // The same word the day's notification was planned with.
    change({ day: today, ...wordForDay(today, levels, new Set(words.map((w) => w.id))) });
  }, [ready, stored, current, today, levels, words, change]);

  const saved = current ? getWord(current.word) : undefined;
  const entry = saved ?? current?.entry;

  const needsLookup = current !== null && !entry;
  useEffect(() => {
    if (!current || !needsLookup || !isFocused) return;
    let cancelled = false;
    setLookupError(null);
    lookUpWord(current.word)
      .then((found) => {
        if (!cancelled) change({ ...current, entry: found });
      })
      .catch((error: unknown) => {
        if (!cancelled) setLookupError(error instanceof WordNotFoundError ? 'notFound' : 'unavailable');
      });
    return () => {
      cancelled = true;
    };
    // Only for a new word or a new visit, not whenever the callbacks change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.word, needsLookup, isFocused, visit]);

  if (!current) return null;
  return { word: current.word, level: current.level, entry, saved: saved !== undefined, lookupError, shuffle };
}
