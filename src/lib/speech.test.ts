import * as Speech from 'expo-speech';
import { accentOrder, pickVoice, speakWord } from './speech';

jest.mock('expo-speech', () => ({ getAvailableVoicesAsync: jest.fn(), speak: jest.fn() }));

const voice = (identifier: string, language: string) => ({ identifier, language });
const voices = [
  voice('en-us-x-sfg-network', 'en-US'),
  voice('en-us-x-sfg-local', 'en-US'),
  voice('en-gb-x-gba-local', 'en-GB'),
  voice('en-GB-language', 'en-GB'),
];

describe('accentOrder', () => {
  it('puts the preferred accent first and keeps both', () => {
    expect(accentOrder('en-US')).toEqual(['en-US', 'en-GB']);
    expect(accentOrder('en-GB')).toEqual(['en-GB', 'en-US']);
  });
});

describe('pickVoice', () => {
  it('prefers the default voice for the accent', () => {
    expect(pickVoice(voices, 'en-GB')).toBe('en-GB-language');
  });

  it('prefers an offline voice over a network one', () => {
    expect(pickVoice(voices, 'en-US')).toBe('en-us-x-sfg-local');
  });

  it('uses a network voice when it is the only one', () => {
    expect(pickVoice(voices.slice(0, 1), 'en-US')).toBe('en-us-x-sfg-network');
  });

  it('finds nothing when the phone lacks the accent', () => {
    expect(pickVoice(voices.slice(0, 2), 'en-GB')).toBeUndefined();
  });
});

describe('speakWord', () => {
  it('still speaks when voices cannot be listed, and tries again next time', async () => {
    jest.mocked(Speech.getAvailableVoicesAsync).mockRejectedValueOnce(new Error('no engine'));
    expect(await speakWord('hoard', 'en-GB')).toBe(false);
    expect(Speech.speak).toHaveBeenLastCalledWith('hoard', { language: 'en', voice: undefined });

    jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValueOnce(voices as Speech.Voice[]);
    expect(await speakWord('hoard', 'en-GB')).toBe(true);
    expect(Speech.speak).toHaveBeenLastCalledWith('hoard', { language: 'en', voice: 'en-GB-language' });
  });
});
