import { DEFAULT_SETTINGS, migrateLegacyReminder, nextFreeTime, parseSettings, replaceTime } from './settings';

const t = (hour: number, minute = 0) => ({ hour, minute });

describe('parseSettings', () => {
  it('falls back to the defaults for missing or unreadable settings', () => {
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('junk')).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid fields and replaces invalid ones with their defaults', () => {
    const s = parseSettings({ pace: 'fast', pronunciation: 'en-GB', maxCardsPerSession: 7 });
    expect(s.pace).toBe('normal');
    expect(s.pronunciation).toBe('en-GB');
    expect(s.maxCardsPerSession).toBeNull();
  });

  it('keeps a chosen theme, and follows the phone for settings saved before themes', () => {
    expect(parseSettings({ theme: 'dark' }).theme).toBe('dark');
    expect(parseSettings({ pace: 'relaxed' }).theme).toBe('system');
  });

  it('keeps the chosen word levels, and uses all of them when none are valid', () => {
    expect(parseSettings({ wordLevels: ['C1', 'B2', 'Z9'] }).wordLevels).toEqual(['B2', 'C1']);
    expect(parseSettings({ wordLevels: [] }).wordLevels).toEqual(DEFAULT_SETTINGS.wordLevels);
    expect(parseSettings({ pace: 'relaxed' }).wordLevels).toHaveLength(6);
  });

  it('keeps a valid word of the day time, and is off otherwise', () => {
    expect(parseSettings({ wordOfDayTime: t(9, 30) }).wordOfDayTime).toEqual(t(9, 30));
    expect(parseSettings({ wordOfDayTime: t(24) }).wordOfDayTime).toBeNull();
    expect(parseSettings({ pace: 'relaxed' }).wordOfDayTime).toBeNull();
  });

  it('drops invalid and duplicate reminder times, sorts them and keeps at most 3', () => {
    const s = parseSettings({
      reminderTimes: [t(20), t(8), t(8), t(25), t(9, 15), t(7)],
    });
    expect(s.reminderTimes).toEqual([t(7), t(8), t(9, 15)]);
  });

  it('keeps an empty reminder list (reminders off)', () => {
    expect(parseSettings({ reminderTimes: [] }).reminderTimes).toEqual([]);
  });
});

describe('migrateLegacyReminder', () => {
  it('turns an enabled reminder into its one time', () => {
    const s = migrateLegacyReminder({ enabled: true, hour: 7, minute: 30 });
    expect(s.reminderTimes).toEqual([t(7, 30)]);
    expect({ ...s, reminderTimes: DEFAULT_SETTINGS.reminderTimes }).toEqual(DEFAULT_SETTINGS);
  });

  it('turns a disabled reminder into no reminders', () => {
    expect(migrateLegacyReminder({ enabled: false, hour: 7, minute: 30 }).reminderTimes).toEqual([]);
  });
});

describe('nextFreeTime', () => {
  it('suggests 8 PM, then the first free whole hour, then nothing at 3', () => {
    expect(nextFreeTime([])).toEqual(t(20));
    expect(nextFreeTime([t(20)])).toEqual(t(0));
    expect(nextFreeTime([t(0), t(8), t(20)])).toBeNull();
  });
});

describe('replaceTime', () => {
  it('changes one reminder and keeps the list sorted', () => {
    expect(replaceTime([t(8), t(20)], 0, t(21))).toEqual([t(20), t(21)]);
  });

  it('refuses a time another reminder already has, instead of dropping one', () => {
    expect(replaceTime([t(8), t(20)], 0, t(20))).toBeNull();
  });

  it('allows picking the same time again for the same reminder', () => {
    expect(replaceTime([t(8), t(20)], 1, t(20))).toEqual([t(8), t(20)]);
  });
});
