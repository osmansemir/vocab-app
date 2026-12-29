import {
  DICTIONARY_URL,
  DictionaryUnavailableError,
  lookUpWord,
  normalizeQuery,
  parseEntries,
  webSearchUrl,
  WordNotFoundError,
} from './dictionary';

// Shape of a real Free Dictionary API answer, trimmed.
const SAMPLE = [
  {
    word: 'hello',
    phonetics: [{ audio: 'x.mp3' }, { text: '/həˈləʊ/' }],
    meanings: [
      {
        partOfSpeech: 'noun',
        definitions: [{ definition: '"Hello!" or an equivalent greeting.', synonyms: [] }],
        synonyms: ['greeting'],
      },
      {
        partOfSpeech: 'interjection',
        definitions: [
          {
            definition: 'A greeting (salutation) said when meeting someone.',
            example: 'Hello, everyone.',
            synonyms: [],
          },
        ],
      },
    ],
  },
  {
    word: 'hello',
    meanings: [
      {
        partOfSpeech: 'noun',
        definitions: [{ definition: '"Hello!" or an equivalent greeting.' }],
      },
    ],
  },
];

const response = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

describe('parseEntries', () => {
  it('flattens meanings into senses with examples and synonyms, without duplicates', () => {
    const entry = parseEntries(SAMPLE, 'hello');
    expect(entry.word).toBe('hello');
    expect(entry.phonetic).toBe('/həˈləʊ/');
    expect(entry.senses).toHaveLength(2);
    expect(entry.senses[0]).toEqual({
      partOfSpeech: 'noun',
      definition: '"Hello!" or an equivalent greeting.',
      example: undefined,
      synonyms: ['greeting'],
    });
    expect(entry.senses[1].example).toBe('Hello, everyone.');
  });

  it('treats an empty or odd answer as not found', () => {
    expect(() => parseEntries([], 'zzz')).toThrow(WordNotFoundError);
    expect(() => parseEntries({ title: 'No Definitions Found' }, 'zzz')).toThrow(WordNotFoundError);
  });
});

describe('lookUpWord', () => {
  it('builds the URL from a cleaned-up query', async () => {
    const fetchFn = jest.fn(async () => response(200, SAMPLE));
    await lookUpWord('  Hello ', fetchFn as unknown as typeof fetch);
    expect(fetchFn).toHaveBeenCalledWith(`${DICTIONARY_URL}hello`);
    expect(normalizeQuery('  Ice   Cream ')).toBe('ice cream');
  });

  it('tries Wiktionary when the dictionary lacks the word', async () => {
    const answer = {
      en: [{ partOfSpeech: 'Noun', language: 'English', definitions: [{ definition: '<b>Charm</b>.' }] }],
    };
    const fetchFn = jest.fn(async (url: string) =>
      url.startsWith(DICTIONARY_URL) ? response(404, {}) : response(200, answer),
    );
    const entry = await lookUpWord('Rizz', fetchFn as unknown as typeof fetch);
    expect(entry).toMatchObject({ word: 'rizz', source: 'wiktionary', senses: [{ definition: 'Charm.' }] });
  });

  it('reports a word neither has as not found', async () => {
    const fetchFn = jest.fn(async () => response(404, { title: 'No Definitions Found' }));
    await expect(lookUpWord('qwrtyp', fetchFn as unknown as typeof fetch)).rejects.toBeInstanceOf(
      WordNotFoundError,
    );
  });

  it('reports no internet as unavailable', async () => {
    const fetchFn = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    await expect(lookUpWord('hello', fetchFn as unknown as typeof fetch)).rejects.toBeInstanceOf(
      DictionaryUnavailableError,
    );
  });
});

describe('webSearchUrl', () => {
  it('searches for the meaning, with the word encoded', () => {
    expect(webSearchUrl('rock & roll')).toBe('https://www.google.com/search?q=rock%20%26%20roll%20meaning');
  });
});
