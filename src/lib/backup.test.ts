import { backupFileName, createBackup, importPrompt, mergeWords, parseBackup } from './backup';
import { newSrsState, review } from './srs';
import type { SavedWord } from './types';

const now = new Date('2027-01-05T10:00:00');

function saved(word: string, savedAt = '2027-01-01T10:00:00.000Z'): SavedWord {
  return {
    id: word.toLowerCase(),
    word,
    phonetic: '/x/',
    senses: [{ partOfSpeech: 'noun', definition: 'A thing.', example: 'One thing.', synonyms: ['object'] }],
    savedAt,
    srs: newSrsState(new Date(savedAt)),
  };
}

const reviewed = (word: SavedWord, at: string): SavedWord => ({
  ...word,
  srs: review(word.srs, 'good', new Date(at)),
});

const fileWith = (words: unknown[], extra: object = {}) =>
  JSON.stringify({ app: 'vocahoarder', version: 1, words, ...extra });

describe('createBackup and parseBackup', () => {
  it('round-trips words with their review progress', () => {
    const words = [reviewed(saved('Ephemeral'), '2027-01-02T10:00:00Z'), saved('hoard')];
    expect(parseBackup(createBackup(words, now))).toEqual({ ok: true, words, skipped: 0 });
  });

  it('accepts words saved before reviews were counted', () => {
    const word = saved('hoard');
    delete word.srs.reviewCount;
    expect(parseBackup(createBackup([word], now))).toEqual({ ok: true, words: [word], skipped: 0 });
  });

  it('keeps where a word came from', () => {
    const word: SavedWord = { ...saved('rizz'), source: 'wiktionary' };
    expect(parseBackup(createBackup([word], now))).toEqual({ ok: true, words: [word], skipped: 0 });
  });

  it('names the file after the local day', () => {
    expect(backupFileName(now)).toBe('vocahoarder-2027-01-05.json');
  });

  it.each([
    ['cut-off JSON', createBackup([saved('hoard')], now).slice(0, -20)],
    ['another JSON file', '{"words":[]}'],
    ['null', 'null'],
    ['no word list', JSON.stringify({ app: 'vocahoarder', version: 1 })],
    ['no words', fileWith([])],
    ['only unreadable words', fileWith([{ word: 'hoard' }])],
  ])('rejects %s', (_name, text) => {
    expect(parseBackup(text).ok).toBe(false);
  });

  it('asks for an app update when the format is newer', () => {
    const result = parseBackup(fileWith([saved('hoard')], { version: 2 }));
    expect(result).toEqual({ ok: false, error: expect.stringContaining('newer version') });
  });

  it.each([
    ['an impossible due date', { dueDate: '2027-02-30' }],
    ['a negative interval', { intervalDays: -1 }],
    ['a missing ease', { ease: undefined }],
  ])('skips a word with %s and keeps the rest', (_name, srs) => {
    const bad = saved('bad');
    const result = parseBackup(fileWith([{ ...bad, srs: { ...bad.srs, ...srs } }, saved('hoard')]));
    expect(result).toEqual({ ok: true, words: [saved('hoard')], skipped: 1 });
  });
});

describe('mergeWords', () => {
  const older = saved('old', '2026-12-01T10:00:00.000Z');
  const newer = saved('new', '2027-01-03T10:00:00.000Z');

  it('adds missing words, newest first, and keeps words not in the file', () => {
    expect(mergeWords([older], [newer])).toEqual({ words: [newer, older], added: 1, updated: 0 });
  });

  it('takes the imported copy when it was reviewed more recently', () => {
    const imported = reviewed(older, '2027-01-04T10:00:00Z');
    expect(mergeWords([older], [imported])).toEqual({ words: [imported], added: 0, updated: 1 });
  });

  it('keeps the current copy when it was reviewed more recently, or on a tie', () => {
    const current = reviewed(older, '2027-01-04T10:00:00Z');
    const stale = reviewed(older, '2027-01-02T10:00:00Z');
    expect(mergeWords([current], [stale])).toEqual({ words: [current], added: 0, updated: 0 });
    expect(mergeWords([current], [{ ...current, phonetic: '/y/' }]).words).toEqual([current]);
  });

  it('counts a word repeated in the file once', () => {
    const again = reviewed(newer, '2027-01-04T10:00:00Z');
    expect(mergeWords([], [newer, again])).toEqual({ words: [again], added: 1, updated: 0 });
  });
});

describe('importPrompt', () => {
  it('says what will change', () => {
    expect(importPrompt(42, 3, 0)).toBe('Add 42 new words and update 3?');
    expect(importPrompt(1, 0, 0)).toBe('Add 1 new word?');
    expect(importPrompt(0, 1, 0)).toBe('Update 1 word?');
    expect(importPrompt(2, 0, 1)).toBe('Add 2 new words? 1 word in the file can’t be read and will be skipped.');
  });
});
