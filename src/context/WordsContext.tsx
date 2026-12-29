import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { mergeWords } from '../lib/backup';
import { applyReminders } from '../lib/notifications';
import { DEFAULT_SETTINGS, normalizeTimes, type Settings } from '../lib/settings';
import { newSrsState, review, type Grade } from '../lib/srs';
import { loadSettings, loadWords, saveSettings, saveWords } from '../lib/storage';
import type { SavedWord, WordEntry } from '../lib/types';
import { wordId } from '../lib/wordId';

type WordsContextValue = {
  ready: boolean;
  /** True once settings are read, or couldn't be. */
  settingsLoaded: boolean;
  words: SavedWord[];
  getWord: (word: string) => SavedWord | undefined;
  addWord: (entry: WordEntry) => void;
  removeWord: (id: string) => void;
  gradeWord: (id: string, grade: Grade) => void;
  settings: Settings;
  /** Change some settings. Resolves to false if new reminders couldn't be scheduled. */
  updateSettings: (patch: Partial<Settings>) => Promise<boolean>;
  /** Call after today's word changes, so its notification names the new one. */
  replanReminders: () => void;
  /** Start every word over, due today. */
  resetSchedule: () => void;
  /** Merge words from a backup into the saved ones. Never removes a word. */
  importWords: (imported: SavedWord[]) => void;
};

const RESCHEDULE_DELAY_MS = 1000;

const WordsContext = createContext<WordsContextValue | null>(null);

export function WordsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [words, setWords] = useState<SavedWord[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    (async () => {
      const settingsRead = loadSettings()
        .then(setSettings)
        .finally(() => setSettingsLoaded(true));
      await Promise.all([loadWords().then(setWords), settingsRead]);
      setReady(true);
    })();
  }, []);

  // Reschedule reminders whenever the words or today's word change (and once on launch, which
  // also restores them after app updates). Debounced so a review session
  // reschedules once, not after every card.
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const isLaunch = useRef(true);
  const [replanCount, setReplanCount] = useState(0);
  const replanReminders = useCallback(() => setReplanCount((n) => n + 1), []);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      applyReminders(settingsRef.current, words, { askIfNeeded: isLaunch.current }).catch(() => {});
      isLaunch.current = false;
    }, RESCHEDULE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, words, replanCount]);

  // Keep the phone's copy in step with every change.
  const update = useCallback((change: (prev: SavedWord[]) => SavedWord[]) => {
    setWords((prev) => {
      const next = change(prev);
      saveWords(next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo<WordsContextValue>(
    () => ({
      ready,
      settingsLoaded,
      words,
      getWord: (word) => words.find((w) => w.id === wordId(word)),
      addWord: (entry) =>
        update((prev) => {
          const id = wordId(entry.word);
          if (prev.some((w) => w.id === id)) return prev;
          const now = new Date();
          return [{ ...entry, id, savedAt: now.toISOString(), srs: newSrsState(now) }, ...prev];
        }),
      removeWord: (id) => update((prev) => prev.filter((w) => w.id !== id)),
      gradeWord: (id, grade) =>
        update((prev) =>
          prev.map((w) =>
            w.id === id ? { ...w, srs: review(w.srs, grade, new Date(), settings.pace) } : w,
          ),
        ),
      replanReminders,
      resetSchedule: () =>
        update((prev) => {
          const now = new Date();
          return prev.map((w) => ({ ...w, srs: newSrsState(now) }));
        }),
      importWords: (imported) => update((prev) => mergeWords(prev, imported).words),
      settings,
      updateSettings: async (patch) => {
        const next: Settings = { ...settingsRef.current, ...patch };
        next.reminderTimes = normalizeTimes(next.reminderTimes);
        settingsRef.current = next;
        setSettings(next);
        await saveSettings(next);
        const remindersChanged =
          'reminderTimes' in patch ||
          'maxCardsPerSession' in patch ||
          'wordOfDayTime' in patch ||
          'wordLevels' in patch;
        if (!remindersChanged) return true;
        try {
          return await applyReminders(next, words, { askIfNeeded: !!patch.reminderTimes || !!patch.wordOfDayTime });
        } catch {
          return false;
        }
      },
    }),
    [ready, settingsLoaded, words, settings, update, replanReminders],
  );

  return <WordsContext.Provider value={value}>{children}</WordsContext.Provider>;
}

export function useWords(): WordsContextValue {
  const ctx = useContext(WordsContext);
  if (!ctx) throw new Error('useWords must be used inside WordsProvider');
  return ctx;
}
