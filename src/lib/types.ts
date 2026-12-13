export type Sense = {
  partOfSpeech: string;
  definition: string;
  example?: string;
  synonyms: string[];
};

export type WordEntry = {
  word: string;
  phonetic?: string;
  senses: Sense[];
};

export type SrsState = {
  /** Successful reviews in a row since the last "Again". */
  repetitions: number;
  /** Current gap between reviews, in days. */
  intervalDays: number;
  /** SM-2 ease factor (how fast intervals grow). Never below 1.3. */
  ease: number;
  /** Local calendar day the card is next due, as YYYY-MM-DD. */
  dueDate: string;
  /** How many times the word was forgotten. */
  lapses: number;
  lastReviewedAt?: string;
};

export type SavedWord = WordEntry & {
  /** Lower-case word, used as the key. */
  id: string;
  savedAt: string;
  srs: SrsState;
};

export type ReminderSettings = {
  enabled: boolean;
  hour: number;
  minute: number;
};
