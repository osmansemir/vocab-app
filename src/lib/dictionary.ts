import type { Sense, WordEntry } from './types';
import { lookUpOnWiktionary } from './wiktionary';

/**
 * Free Dictionary API (https://dictionaryapi.dev): free, no key needed.
 * Definitions come from Wiktionary under CC BY-SA 3.0.
 */
export const DICTIONARY_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/';

export class WordNotFoundError extends Error {
  constructor(public word: string) {
    super(`No definition found for "${word}".`);
    this.name = 'WordNotFoundError';
  }
}

export class DictionaryUnavailableError extends Error {
  constructor(message = "Couldn't reach the dictionary. Check your internet connection.") {
    super(message);
    this.name = 'DictionaryUnavailableError';
  }
}

/** A Google search for a word's meaning, for words neither dictionary has. */
export function webSearchUrl(word: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`${word} meaning`)}`;
}

type ApiDefinition = { definition?: string; example?: string; synonyms?: string[] };
type ApiMeaning = {
  partOfSpeech?: string;
  definitions?: ApiDefinition[];
  synonyms?: string[];
};
type ApiEntry = {
  word?: string;
  phonetic?: string;
  phonetics?: { text?: string; audio?: string }[];
  meanings?: ApiMeaning[];
};

export function normalizeQuery(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Merge the API's entries into one word with a flat list of senses. */
export function parseEntries(data: unknown, query: string): WordEntry {
  if (!Array.isArray(data) || data.length === 0) throw new WordNotFoundError(query);
  const entries = data as ApiEntry[];

  const phonetic =
    entries.map((e) => e.phonetic).find((p) => !!p) ??
    entries.flatMap((e) => e.phonetics ?? []).map((p) => p.text).find((t) => !!t);

  const senses: Sense[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    for (const meaning of entry.meanings ?? []) {
      for (const def of meaning.definitions ?? []) {
        const definition = def.definition?.trim();
        if (!definition) continue;
        const key = `${meaning.partOfSpeech}|${definition}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const synonyms = [...(def.synonyms ?? []), ...(meaning.synonyms ?? [])];
        senses.push({
          partOfSpeech: meaning.partOfSpeech ?? '',
          definition,
          example: def.example?.trim() || undefined,
          synonyms: [...new Set(synonyms)].slice(0, 6),
        });
      }
    }
  }
  if (senses.length === 0) throw new WordNotFoundError(query);

  return { word: entries[0].word ?? query, phonetic: phonetic || undefined, senses };
}

/** Look a word up, trying Wiktionary (which has more slang) if the first dictionary lacks it. */
export async function lookUpWord(
  input: string,
  fetchFn: typeof fetch = fetch,
): Promise<WordEntry> {
  const query = normalizeQuery(input);
  if (!query) throw new WordNotFoundError(input);

  let response: Response;
  try {
    response = await fetchFn(DICTIONARY_URL + encodeURIComponent(query));
  } catch {
    throw new DictionaryUnavailableError();
  }
  if (response.status === 404) {
    const entry = await lookUpOnWiktionary(query, fetchFn);
    if (!entry) throw new WordNotFoundError(query);
    return entry;
  }
  if (!response.ok) {
    throw new DictionaryUnavailableError(
      `The dictionary didn't answer (error ${response.status}). Try again in a minute.`,
    );
  }
  return parseEntries(await response.json(), query);
}
