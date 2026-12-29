import { fetchSuggestions, MAX_SUGGESTIONS, mergeSuggestions } from './suggestions';

const reply = (body: unknown, ok = true) =>
  jest.fn(async () => ({ ok, json: async () => body }) as Response);

describe('fetchSuggestions', () => {
  it('asks for the encoded query and returns the words in order', async () => {
    const fetchFn = reply([{ word: 'hoar frost', score: 2 }, { word: 'Hoard', score: 1 }]);
    expect(await fetchSuggestions('hoar f', fetchFn)).toEqual(['hoar frost', 'hoard']);
    expect(fetchFn).toHaveBeenCalledWith(expect.stringContaining('?s=hoar%20f&'));
  });

  it('skips malformed items', async () => {
    expect(await fetchSuggestions('ho', reply([null, 'x', {}, { word: 3 }, { word: ' ' }, { word: 'hoard' }]))).toEqual([
      'hoard',
    ]);
    expect(await fetchSuggestions('ho', reply({ error: 'no' }))).toEqual([]);
  });

  it('returns nothing when the service fails or is offline', async () => {
    expect(await fetchSuggestions('ho', reply([{ word: 'hoard' }], false))).toEqual([]);
    const offline = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    expect(await fetchSuggestions('ho', offline)).toEqual([]);
  });
});

describe('mergeSuggestions', () => {
  const none = { query: '', words: [] };

  it('puts matching saved words first, without repeating them', () => {
    const remote = { query: 'ho', words: ['hoar', 'hoard'] };
    expect(mergeSuggestions('ho', ['Hoard', 'ephemeral'], remote)).toEqual([
      { word: 'hoard', saved: true },
      { word: 'hoar', saved: false },
    ]);
  });

  it('works from saved words alone', () => {
    expect(mergeSuggestions('eph', ['ephemeral'], none)).toEqual([{ word: 'ephemeral', saved: true }]);
  });

  it('keeps corrections for the current query but not for an earlier one', () => {
    const remote = { query: 'recie', words: ['recipe', 'recieve'] };
    expect(mergeSuggestions('recie', [], remote).map((s) => s.word)).toEqual(['recipe', 'recieve']);
    expect(mergeSuggestions('reciev', [], remote).map((s) => s.word)).toEqual(['recieve']);
  });

  it('suggests nothing for a very short query', () => {
    expect(mergeSuggestions('h', ['hoard'], { query: 'h', words: ['hoar'] })).toEqual([]);
  });

  it('limits the list', () => {
    const words = Array.from({ length: 10 }, (_, i) => `ho${i}`);
    expect(mergeSuggestions('ho', words, none)).toHaveLength(MAX_SUGGESTIONS);
  });
});
