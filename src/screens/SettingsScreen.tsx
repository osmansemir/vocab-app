import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { themedStyles } from '../context/ThemeContext';
import { useWords } from '../context/WordsContext';
import { importPrompt, mergeWords, parseBackup } from '../lib/backup';
import { pickBackupText, shareBackup } from '../lib/backupFile';
import { formatTime } from '../lib/notifications';
import {
  DEFAULT_WORD_OF_DAY_TIME,
  MAX_CARDS_OPTIONS,
  MAX_REMINDERS,
  nextFreeTime,
  replaceTime,
  type Pace,
  type Pronunciation,
  type ReminderTime,
  type ThemeSetting,
} from '../lib/settings';
import { toggleLevel, WORD_LEVELS, wordCount } from '../lib/wordLevels';
import { fonts, fontSize, radius, spacing } from '../theme';

const PACE_OPTIONS: { value: Pace; label: string }[] = [
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'normal', label: 'Normal' },
  { value: 'intensive', label: 'Intensive' },
];

const PACE_HINT: Record<Pace, string> = {
  relaxed: 'Words come back a quarter later than normal.',
  normal: 'The standard spacing.',
  intensive: 'Words come back a fifth sooner than normal.',
};

const PRONUNCIATION_OPTIONS: { value: Pronunciation; label: string }[] = [
  { value: 'en-US', label: 'US' },
  { value: 'en-GB', label: 'UK' },
];

const THEME_OPTIONS: { value: ThemeSetting; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const MAX_CARDS_CHOICES = MAX_CARDS_OPTIONS.map((value) => ({
  value,
  label: value === null ? 'Off' : String(value),
}));

const notificationsOff = () =>
  Alert.alert('Notifications are off', 'Allow notifications for this app in your phone settings.');

function pickTime(current: ReminderTime, onPick: (time: ReminderTime) => void) {
  if (Platform.OS !== 'android') return;
  const value = new Date();
  value.setHours(current.hour, current.minute, 0, 0);
  DateTimePickerAndroid.open({
    mode: 'time',
    value,
    onValueChange: (_event, date) => onPick({ hour: date.getHours(), minute: date.getMinutes() }),
  });
}

export function SettingsScreen() {
  const styles = useStyles();
  const { ready, words, settings, updateSettings, resetSchedule, importWords } = useWords();
  const [backupBusy, setBackupBusy] = useState(false);
  const times = settings.reminderTimes;

  const saveTimes = async (next: ReminderTime[]) => {
    const ok = await updateSettings({ reminderTimes: next });
    if (!ok && next.length > 0) notificationsOff();
  };

  const editTime = (index: number) =>
    pickTime(times[index], (time) => {
      const next = replaceTime(times, index, time);
      if (next) saveTimes(next);
      else Alert.alert('Already set', `You already have a reminder at ${formatTime(time.hour, time.minute)}.`);
    });

  const saveWordOfDayTime = async (wordOfDayTime: ReminderTime | null) => {
    const ok = await updateSettings({ wordOfDayTime });
    if (!ok && wordOfDayTime) notificationsOff();
  };

  const addTime = () => {
    const time = nextFreeTime(times);
    if (time) saveTimes([...times, time]);
  };

  const confirmReset = () =>
    Alert.alert('Reset schedule?', 'Every word will start over and be due today.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetSchedule },
    ]);

  const exportBackup = async () => {
    setBackupBusy(true);
    try {
      await shareBackup(words, new Date());
    } catch {
      Alert.alert('Export failed', 'Your words couldn’t be exported. Please try again.');
    } finally {
      setBackupBusy(false);
    }
  };

  const importBackup = async () => {
    setBackupBusy(true);
    try {
      const text = await pickBackupText();
      if (text === null) return;
      const backup = parseBackup(text);
      if (!backup.ok) {
        Alert.alert('Can’t import this file', backup.error);
        return;
      }
      const { added, updated } = mergeWords(words, backup.words);
      if (added + updated === 0) {
        Alert.alert('Nothing to import', 'Your words are already up to date with this backup.');
        return;
      }
      Alert.alert('Import words?', importPrompt(added, updated, backup.skipped), [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Import', onPress: () => importWords(backup.words) },
      ]);
    } catch {
      Alert.alert('Import failed', 'The file couldn’t be read. Your words haven’t changed.');
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Section title="Theme">
        <Segmented options={THEME_OPTIONS} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
        {settings.theme === 'system' && <Text style={styles.hint}>Follows your phone’s light or dark mode.</Text>}
      </Section>

      <Section title="Reminders">
        <Text style={styles.subtitle}>Review</Text>
        <Text style={styles.hint}>Up to {MAX_REMINDERS} a day, only on days with words due.</Text>
        {times.map((t, i) => (
          <TimeRow
            key={`${t.hour}:${t.minute}`}
            time={t}
            name="review"
            onEdit={() => editTime(i)}
            onRemove={() => saveTimes(times.filter((_, j) => j !== i))}
          />
        ))}
        {times.length < MAX_REMINDERS && <AddReminder name="review" onPress={addTime} />}

        <View style={styles.divider} />
        <Text style={styles.subtitle}>Word of the day</Text>
        <Text style={styles.hint}>Once a day, with that day’s word.</Text>
        {settings.wordOfDayTime ? (
          <TimeRow
            time={settings.wordOfDayTime}
            name="word of the day"
            onEdit={() => pickTime(settings.wordOfDayTime ?? DEFAULT_WORD_OF_DAY_TIME, saveWordOfDayTime)}
            onRemove={() => saveWordOfDayTime(null)}
          />
        ) : (
          <AddReminder name="word of the day" onPress={() => saveWordOfDayTime(DEFAULT_WORD_OF_DAY_TIME)} />
        )}
      </Section>

      <Section title="Review">
        <Text style={styles.label}>Max cards per session</Text>
        <Segmented
          options={MAX_CARDS_CHOICES}
          value={settings.maxCardsPerSession}
          onChange={(maxCardsPerSession) => updateSettings({ maxCardsPerSession })}
        />
        <Text style={[styles.label, { marginTop: spacing.md }]}>Pace</Text>
        <Segmented options={PACE_OPTIONS} value={settings.pace} onChange={(pace) => updateSettings({ pace })} />
        <Text style={styles.hint}>{PACE_HINT[settings.pace]} Applies from each word’s next review.</Text>
      </Section>

      <Section title="Word of the day">
        <Text style={styles.label}>Levels</Text>
        <View style={styles.segmented}>
          {WORD_LEVELS.map((level) => {
            const checked = settings.wordLevels.includes(level);
            return (
              <Pressable
                key={level}
                onPress={() => updateSettings({ wordLevels: toggleLevel(settings.wordLevels, level) })}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                style={[styles.segment, checked && styles.segmentSelected]}
              >
                <Text style={[styles.segmentText, checked && styles.segmentTextSelected]}>{level}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>
          {wordCount(settings.wordLevels).toLocaleString()} words to draw from. A1 is beginner, C2 is the most advanced.
          Pick at least one.
        </Text>
      </Section>

      <Section title="Backup">
        <Text style={styles.hint}>
          Your words are only on this phone. Export them to a file to keep a copy or move them to another phone.
        </Text>
        <Button
          label="Export words"
          variant="secondary"
          onPress={exportBackup}
          disabled={!ready || backupBusy || words.length === 0}
        />
        <Button
          label="Import words…"
          variant="secondary"
          onPress={importBackup}
          disabled={!ready || backupBusy}
        />
      </Section>

      <Section title="Other">
        <Text style={styles.label}>Accent shown first</Text>
        <Segmented
          options={PRONUNCIATION_OPTIONS}
          value={settings.pronunciation}
          onChange={(pronunciation) => updateSettings({ pronunciation })}
        />
        <Button
          label="Reset schedule for all words…"
          variant="danger"
          onPress={confirmReset}
          style={{ marginTop: spacing.lg }}
        />
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

/** A reminder's time: tap it to change it, or ✕ to remove it. */
function TimeRow({
  time,
  name,
  onEdit,
  onRemove,
}: {
  time: ReminderTime;
  name: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const styles = useStyles();
  const label = formatTime(time.hour, time.minute);
  return (
    <View style={styles.timeRow}>
      <Pressable
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityHint="Opens a time picker"
        style={styles.timeButton}
      >
        <Text style={styles.time}>{label}</Text>
      </Pressable>
      <Pressable
        onPress={onRemove}
        accessibilityRole="button"
        accessibilityLabel={`Remove the ${label} ${name} reminder`}
        hitSlop={8}
      >
        <Text style={styles.remove}>✕</Text>
      </Pressable>
    </View>
  );
}

function AddReminder({ name, onPress }: { name: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Add a ${name} reminder`}>
      <Text style={styles.add}>+ Add reminder</Text>
    </Pressable>
  );
}

function Segmented<T>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.label}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && styles.segmentSelected]}
          >
            <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.lg, gap: spacing.lg },
    section: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
    sectionTitle: { fontSize: fontSize.heading, fontFamily: fonts.display, color: colors.text, marginBottom: spacing.xs },
    label: { fontSize: fontSize.body, color: colors.text },
    hint: { fontSize: fontSize.small, color: colors.muted },
    subtitle: { fontSize: fontSize.body, fontFamily: fonts.displaySemi, color: colors.text },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
    timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    timeButton: { paddingVertical: spacing.xs },
    time: { fontSize: fontSize.title, fontFamily: fonts.displaySemi, color: colors.text },
    remove: { fontSize: fontSize.heading, color: colors.muted, paddingHorizontal: spacing.sm },
    add: { fontSize: fontSize.body, fontFamily: fonts.displaySemi, color: colors.primary, paddingVertical: spacing.sm },
    segmented: {
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    segment: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center' },
    segmentSelected: { backgroundColor: colors.gold },
    segmentText: { fontSize: fontSize.small, color: colors.text },
    segmentTextSelected: { color: colors.onGold, fontFamily: fonts.displaySemi },
  }),
);
