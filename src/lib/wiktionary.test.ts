import { htmlToText, lookUpOnWiktionary, parseWiktionary, WIKTIONARY_URL } from './wiktionary';

// Shape of a real Wiktionary answer, trimmed.
const SAMPLE = {
  en: [
    { partOfSpeech: 'Symbol', language: 'Translingual', definitions: [{ definition: 'A language code.' }] },
    {
      partOfSpeech: 'Noun',
      language: 'English',
      definitions: [
        {
          definition:
            '<span class="usage-label-sense"></span>  A <a href="/wiki/person">person</a>\'s charm. <style>.defdate{font-size:smaller}</style>',
          parsedExamples: [{ example: 'That guy has no <b>rizz</b>.' }, { example: 'Another.' }],
        },
        { definition: '<span></span>' },
      ],
    },
    { partOfSpeech: 'Verb', language: 'English', definitions: [{ definition: 'To <i>charm</i>.' }] },
  ],
  fr: [{ partOfSpeech: 'Noun', language: 'French', definitions: [{ definition: 'Rice.' }] }],
};

const response = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

describe('htmlToText', () => {
  it('drops tags, styles and comments, and tidies spaces', () => {
    expect(htmlToText('<style>.a{b:c}</style> To <b>throw</b>;<!-- x --> to\n <a href="/h">hurl</a>.')).toBe(
      'To throw; to hurl.',
    );
    expect(htmlToText('One:<ol><li>two</li><li>three</li></ol>')).toBe('One: two three');
  });

  it('decodes entities once', () => {
    expect(htmlToText('rock&nbsp;&amp;&#32;roll &#x2019; &amp;lt; &unknown; &#99999999;')).toBe(
      'rock & roll ’ &lt; &unknown; &#99999999;',
    );
  });
});

describe('parseWiktionary', () => {
  it('keeps the English senses as plain text, marked as from Wiktionary', () => {
    expect(parseWiktionary(SAMPLE, 'rizz')).toEqual({
      word: 'rizz',
      source: 'wiktionary',
      senses: [
        {
          partOfSpeech: 'noun',
          definition: "A person's charm.",
          example: 'That guy has no rizz.',
          synonyms: [],
        },
        { partOfSpeech: 'verb', definition: 'To charm.', example: undefined, synonyms: [] },
      ],
    });
  });

  it('returns null without English senses', () => {
    expect(parseWiktionary({ fr: SAMPLE.fr }, 'riz')).toBeNull();
    expect(parseWiktionary({ en: [null, { language: 'English' }] }, 'x')).toBeNull();
    expect(parseWiktionary(null, 'x')).toBeNull();
  });
});

describe('lookUpOnWiktionary', () => {
  it('names the app, since the default Android name is refused', async () => {
    const fetchFn = jest.fn(async () => response(200, SAMPLE));
    await lookUpOnWiktionary('no cap', fetchFn as unknown as typeof fetch);
    expect(fetchFn).toHaveBeenCalledWith(`${WIKTIONARY_URL}no%20cap`, {
      headers: { 'User-Agent': expect.any(String) },
    });
  });

  it('returns null when it has no page or can’t be reached', async () => {
    const missing = jest.fn(async () => response(404, {}));
    const offline = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    expect(await lookUpOnWiktionary('zzqxv', missing as unknown as typeof fetch)).toBeNull();
    expect(await lookUpOnWiktionary('zzqxv', offline as unknown as typeof fetch)).toBeNull();
  });
});
