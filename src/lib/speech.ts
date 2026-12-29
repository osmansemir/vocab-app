import * as Speech from 'expo-speech';
import type { Pronunciation } from './settings';

/** Both accents, the preferred one first. */
export function accentOrder(preferred: Pronunciation): Pronunciation[] {
  return preferred === 'en-GB' ? ['en-GB', 'en-US'] : ['en-US', 'en-GB'];
}

type VoiceInfo = Pick<Speech.Voice, 'identifier' | 'language'>;

/**
 * The best voice for an accent: the engine's own default for it, else one that
 * works offline, else any. Undefined if the phone has no voice for the accent.
 */
export function pickVoice(voices: VoiceInfo[], accent: Pronunciation): string | undefined {
  const ids = voices.filter((v) => v.language === accent).map((v) => v.identifier);
  return (
    ids.find((id) => id.toLowerCase() === `${accent.toLowerCase()}-language`) ??
    ids.find((id) => !id.toLowerCase().includes('network')) ??
    ids[0]
  );
}

let cachedVoices: VoiceInfo[] = [];

async function loadVoices(): Promise<VoiceInfo[]> {
  if (cachedVoices.length === 0) cachedVoices = await Speech.getAvailableVoicesAsync().catch(() => []);
  return cachedVoices;
}

/**
 * Say a word in the chosen accent. On Android, expo-speech rejects languages
 * with a region ("en-GB") and falls back to the phone's language, so the accent
 * has to come from the voice. Resolves to false if the phone has no voice for
 * the accent, in which case the word is said in the default voice.
 */
export async function speakWord(word: string, accent: Pronunciation): Promise<boolean> {
  const voice = pickVoice(await loadVoices(), accent);
  Speech.speak(word, { language: 'en', voice });
  return voice !== undefined;
}
