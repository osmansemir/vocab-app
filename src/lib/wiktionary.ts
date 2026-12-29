import type { Sense, WordEntry } from './types';

/** Wiktionary's own API: free, no key needed. Text is under CC BY-SA 4.0. */
export const WIKTIONARY_URL = 'https://en.wiktionary.org/api/rest_v1/page/definition/';

/** Wiktionary refuses Android's default name (okhttp), so requests need their own. */
const HEADERS = { 'User-Agent': 'vocabulary-app/1.0' };

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntity(entity: string, code: string): string {
  if (!code.startsWith('#')) return ENTITIES[code] ?? entity;
  const isHex = code[1].toLowerCase() === 'x';
  const point = isHex ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
  return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
}

/** Plain text from Wiktionary's HTML: no tags, styles or entities. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?(br|p|div|ol|ul|li|dl|dd|dt)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, decodeEntity)
    .replace(/\s+/g, ' ')
    .trim();
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const records = (value: unknown) => (Array.isArray(value) ? value.filter(isRecord) : []);

const text = (value: unknown) => (typeof value === 'string' ? htmlToText(value) : '');

/** The English senses in an answer. Null if there are none. */
export function parseWiktionary(data: unknown, query: string): WordEntry | null {
  const senses: Sense[] = [];
  for (const group of records(isRecord(data) ? data.en : null)) {
    // The English list also holds "Translingual" symbols and codes.
    if (group.language !== 'English') continue;
    const partOfSpeech = text(group.partOfSpeech).toLowerCase();
    for (const def of records(group.definitions)) {
      const definition = text(def.definition);
      if (!definition) continue;
      const example = records(def.parsedExamples).map((e) => text(e.example)).find((e) => !!e);
      senses.push({ partOfSpeech, definition, example, synonyms: [] });
    }
  }
  return senses.length > 0 ? { word: query, senses, source: 'wiktionary' } : null;
}

/** Look a word up on Wiktionary. Null if it isn't there or can't be reached. */
export async function lookUpOnWiktionary(query: string, fetchFn: typeof fetch): Promise<WordEntry | null> {
  try {
    const response = await fetchFn(WIKTIONARY_URL + encodeURIComponent(query), { headers: HEADERS });
    return response.ok ? parseWiktionary(await response.json(), query) : null;
  } catch {
    return null;
  }
}
