import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { applyReminder } from '../lib/notifications';
import { newSrsState, review, type Grade } from '../lib/srs';
import { DEFAULT_REMINDER, loadReminder, loadWords, saveReminder, saveWords } from '../lib/storage';
import type { ReminderSettings, SavedWord, WordEntry } from '../lib/types';

type WordsContextValue = {
  ready: boolean;
  words: SavedWord[];
  getWord: (word: string) => SavedWord | undefined;
  addWord: (entry: WordEntry) => void;
  removeWord: (id: string) => void;
  gradeWord: (id: string, grade: Grade) => void;
  reminder: ReminderSettings;
  setReminder: (settings: ReminderSettings) => Promise<boolean>;
};

const WordsContext = createContext<WordsContextValue | null>(null);

export const wordId = (word: string) => word.trim().toLowerCase();

export function WordsProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [words, setWords] = useState<SavedWord[]>([]);
  const [reminder, setReminderState] = useState<ReminderSettings>(DEFAULT_REMINDER);

  useEffect(() => {
    (async () => {
      const [storedWords, storedReminder] = await Promise.all([loadWords(), loadReminder()]);
      setWords(storedWords);
      setReminderState(storedReminder);
      setReady(true);
      // Re-apply so the reminder survives app updates and reinstalls.
      applyReminder(storedReminder).catch(() => {});
    })();
  }, []);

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
          prev.map((w) => (w.id === id ? { ...w, srs: review(w.srs, grade, new Date()) } : w)),
        ),
      reminder,
      setReminder: async (settings) => {
        setReminderState(settings);
        await saveReminder(settings);
        try {
          return await applyReminder(settings);
        } catch {
          return false;
        }
      },
    }),
    [ready, words, reminder, update],
  );

  return <WordsContext.Provider value={value}>{children}</WordsContext.Provider>;
}

export function useWords(): WordsContextValue {
  const ctx = useContext(WordsContext);
  if (!ctx) throw new Error('useWords must be used inside WordsProvider');
  return ctx;
}
