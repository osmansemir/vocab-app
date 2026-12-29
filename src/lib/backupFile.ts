import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { backupFileName, createBackup } from './backup';
import type { SavedWord } from './types';

/** Write a backup and open the share sheet, so the user picks where it goes. */
export async function shareBackup(words: SavedWord[], now: Date): Promise<void> {
  const file = new File(Paths.cache, backupFileName(now));
  file.create({ overwrite: true });
  file.write(createBackup(words, now));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your words' });
}

/** Let the user pick a file and return its text, or null if they cancel. */
export async function pickBackupText(): Promise<string | null> {
  // Any type: some apps don't label .json files as JSON, which would grey them out.
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  return picked.canceled ? null : picked.result.text();
}
