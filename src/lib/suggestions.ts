import { normalizeQuery } from './dictionary';

/** Datamuse suggestions (https://www.datamuse.com/api): free, no key needed. */
export const SUGGESTIONS_URL = 'https://api.datamuse.com/sug';

export const MIN_SUGGESTION_LENGTH = 2;
export const MAX_SUGGESTIONS = 6;

export type Suggestion = { word: string; saved: boolean };

/** Words Datamuse returned, and the query they answer. */
export type RemoteSuggestions = { query: string; words: string[] };

function parseWords(data: unknown): string[] {
  if (!Array.isArray(data)) return [];
  return data
    .map((item: unknown) =>
      typeof item === 'object' && item !== null && 'word' in item && typeof item.word === 'string'
        ? normalizeQuery(item.word)
        : '',
    )
    .filter((word) => word !== '');
}

/** Suggestions are optional, so any failure just means there are none. */
export async function fetchSuggestions(query: string, fetchFn: typeof fetch = fetch): Promise<string[]> {
  try {
    const response = await fetchFn(`${SUGGESTIONS_URL}?s=${encodeURIComponent(query)}&max=${MAX_SUGGESTIONS}`);
    return response.ok ? parseWords(await response.json()) : [];
  } catch {
    return [];
  }
}

/**
 * Saved words that start with the query, then Datamuse's words. Words fetched
 * for an earlier query are kept only if they still match, so the list doesn't
 * flicker while the next answer loads.
 */
export function mergeSuggestions(
  query: string,
  savedWords: string[],
  remote: RemoteSuggestions,
): Suggestion[] {
  if (query.length < MIN_SUGGESTION_LENGTH) return [];
  const saved = new Set(savedWords.map(normalizeQuery));
  const matches = [...saved].filter((word) => word.startsWith(query));
  const fetched = remote.query === query ? remote.words : remote.words.filter((word) => word.startsWith(query));
  return [...new Set([...matches, ...fetched])]
    .slice(0, MAX_SUGGESTIONS)
    .map((word) => ({ word, saved: saved.has(word) }));
}
