import { isCurrent, parseWordOfDay, type WordOfDay } from './wordOfDay';

const pick: WordOfDay = { day: '2026-12-29', word: 'candid', level: 'C1' };

describe('isCurrent', () => {
  it('lasts for the day while its level is chosen', () => {
    expect(isCurrent(pick, '2026-12-29', ['B2', 'C1'])).toBe(true);
    expect(isCurrent(pick, '2026-12-30', ['B2', 'C1'])).toBe(false);
    expect(isCurrent(pick, '2026-12-29', ['B2'])).toBe(false);
    expect(isCurrent(null, '2026-12-29', ['C1'])).toBe(false);
  });
});

describe('parseWordOfDay', () => {
  it('reads back a stored pick, with or without its entry', () => {
    const withEntry = { ...pick, entry: { word: 'candid', senses: [] } };
    expect(parseWordOfDay(JSON.parse(JSON.stringify(withEntry)))).toEqual(withEntry);
    expect(parseWordOfDay(pick)).toEqual(pick);
  });

  it('rejects unreadable picks and drops a broken entry', () => {
    expect(parseWordOfDay(undefined)).toBeNull();
    expect(parseWordOfDay({ ...pick, level: 'D1' })).toBeNull();
    expect(parseWordOfDay({ ...pick, entry: 'junk' })).toEqual(pick);
  });
});
