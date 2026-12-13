import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from './settings';
import { loadSettings, saveSettings } from './storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(() => AsyncStorage.clear());

describe('loadSettings', () => {
  it('uses the defaults when nothing is stored', async () => {
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('migrates a turned-off legacy reminder to no reminders', async () => {
    await AsyncStorage.setItem('vocab.reminder.v1', JSON.stringify({ enabled: false, hour: 20, minute: 0 }));
    expect((await loadSettings()).reminderTimes).toEqual([]);
  });

  it('prefers saved settings over the legacy reminder', async () => {
    await AsyncStorage.setItem('vocab.reminder.v1', JSON.stringify({ enabled: true, hour: 6, minute: 0 }));
    await saveSettings({ ...DEFAULT_SETTINGS, pace: 'relaxed' });
    const s = await loadSettings();
    expect(s.pace).toBe('relaxed');
    expect(s.reminderTimes).toEqual(DEFAULT_SETTINGS.reminderTimes);
  });
});
