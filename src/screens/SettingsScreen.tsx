import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { useWords } from '../context/WordsContext';
import { formatTime } from '../lib/notifications';
import {
  MAX_CARDS_OPTIONS,
  MAX_REMINDERS,
  nextFreeTime,
  replaceTime,
  type Pace,
  type Pronunciation,
  type ReminderTime,
} from '../lib/settings';
import { colors, fonts, fontSize, radius, spacing } from '../theme';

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

const MAX_CARDS_CHOICES = MAX_CARDS_OPTIONS.map((value) => ({
  value,
  label: value === null ? 'Off' : String(value),
}));

const notificationsOff = () =>
  Alert.alert('Notifications are off', 'Allow notifications for this app in your phone settings.');

export function SettingsScreen() {
  const { settings, updateSettings, resetSchedule } = useWords();
  const times = settings.reminderTimes;

  const saveTimes = async (next: ReminderTime[]) => {
    const ok = await updateSettings({ reminderTimes: next });
    if (!ok && next.length > 0) notificationsOff();
  };

  const editTime = (index: number) => {
    if (Platform.OS !== 'android') return;
    const value = new Date();
    value.setHours(times[index].hour, times[index].minute, 0, 0);
    DateTimePickerAndroid.open({
      mode: 'time',
      value,
      onValueChange: (_event, date) => {
        const time = { hour: date.getHours(), minute: date.getMinutes() };
        const next = replaceTime(times, index, time);
        if (next) saveTimes(next);
        else Alert.alert('Already set', `You already have a reminder at ${formatTime(time.hour, time.minute)}.`);
      },
    });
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

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Section title="Reminders">
        {times.length === 0 && <Text style={styles.hint}>Reminders are off.</Text>}
        {times.map((t, i) => (
          <View key={`${t.hour}:${t.minute}`} style={styles.timeRow}>
            <Pressable
              onPress={() => editTime(i)}
              accessibilityRole="button"
              accessibilityHint="Opens a time picker"
              style={styles.timeButton}
            >
              <Text style={styles.time}>{formatTime(t.hour, t.minute)}</Text>
            </Pressable>
            <Pressable
              onPress={() => saveTimes(times.filter((_, j) => j !== i))}
              accessibilityRole="button"
              accessibilityLabel={`Remove the ${formatTime(t.hour, t.minute)} reminder`}
              hitSlop={8}
            >
              <Text style={styles.remove}>✕</Text>
            </Pressable>
          </View>
        ))}
        {times.length < MAX_REMINDERS && (
          <Pressable onPress={addTime} accessibilityRole="button">
            <Text style={styles.add}>+ Add reminder</Text>
          </Pressable>
        )}
        <Text style={styles.hint}>Only on days with words due.</Text>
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

      <Section title="Other">
        <Text style={styles.label}>Pronunciation</Text>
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
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  section: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  sectionTitle: { fontSize: fontSize.heading, fontFamily: fonts.display, color: colors.text, marginBottom: spacing.xs },
  label: { fontSize: fontSize.body, color: colors.text },
  hint: { fontSize: fontSize.small, color: colors.muted },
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
});
