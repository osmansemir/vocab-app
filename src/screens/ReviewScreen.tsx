import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Speech from 'expo-speech';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { SenseList } from '../components/SenseList';
import { useWords } from '../context/WordsContext';
import { daysUntil, formatInterval } from '../lib/dates';
import { formatTime } from '../lib/notifications';
import { dueWords, GRADES, previewInterval, type Grade } from '../lib/srs';
import { colors, radius, spacing } from '../theme';

const STEP_MINUTES = 15;
const MINUTES_PER_DAY = 24 * 60;

const GRADE_LABEL: Record<Grade, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

export function ReviewScreen() {
  const { words, gradeWord, ready } = useWords();
  // The session's queue is fixed when it starts; "Again" cards go to the back once more.
  const [queue, setQueue] = useState<string[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const due = useMemo(() => dueWords(words, new Date()), [words]);

  useEffect(() => {
    if (ready && queue === null) setQueue(due.map((w) => w.id));
  }, [ready, due, queue]);

  const currentId = queue?.[0];
  const current = words.find((w) => w.id === currentId);

  const startNewSession = () => {
    setQueue(dueWords(words, new Date()).map((w) => w.id));
    setReviewedCount(0);
    setRevealed(false);
  };

  const grade = (g: Grade) => {
    if (!current || !queue) return;
    gradeWord(current.id, g);
    setReviewedCount((n) => n + 1);
    setRevealed(false);
    const rest = queue.slice(1);
    const alreadyRequeued = rest.includes(current.id);
    setQueue(g === 'again' && !alreadyRequeued ? [...rest, current.id] : rest);
  };

  if (!ready || queue === null) return <View style={styles.container} />;

  if (!current) {
    return <DoneView reviewedCount={reviewedCount} dueNow={due.length} onStart={startNewSession} />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.progress}>{queue.length} left</Text>
      <ScrollView style={styles.card} contentContainerStyle={styles.cardContent}>
        <Text style={styles.word}>{current.word}</Text>
        {!!current.phonetic && <Text style={styles.phonetic}>{current.phonetic}</Text>}
        <Pressable onPress={() => Speech.speak(current.word, { language: 'en-US' })}>
          <Text style={styles.speak}>🔊 Say it</Text>
        </Pressable>
        {revealed ? (
          <View style={styles.answer}>
            <SenseList senses={current.senses} limit={3} />
          </View>
        ) : (
          <Text style={styles.hint}>Try to recall what it means, then show the answer.</Text>
        )}
      </ScrollView>

      {revealed ? (
        <View style={styles.grades}>
          {GRADES.map((g) => (
            <Pressable
              key={g}
              onPress={() => grade(g)}
              style={({ pressed }) => [styles.gradeBtn, { borderColor: colors[g] }, pressed && { opacity: 0.6 }]}
            >
              <Text style={[styles.gradeLabel, { color: colors[g] }]}>{GRADE_LABEL[g]}</Text>
              <Text style={styles.gradeNext}>{formatInterval(previewInterval(current.srs, g))}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Button label="Show answer" onPress={() => setRevealed(true)} />
      )}
    </View>
  );
}

function DoneView({
  reviewedCount,
  dueNow,
  onStart,
}: {
  reviewedCount: number;
  dueNow: number;
  onStart: () => void;
}) {
  const { words, reminder, setReminder } = useWords();
  const now = new Date();
  const upcoming = words
    .map((w) => daysUntil(w.srs.dueDate, now))
    .filter((d) => d > 0)
    .sort((a, b) => a - b);

  const setTime = (hour: number, minute: number) => setReminder({ ...reminder, hour, minute });

  const nudgeTime = (minuteDelta: number) => {
    const total = (reminder.hour * 60 + reminder.minute + minuteDelta + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    setTime(Math.floor(total / 60), total % 60);
  };

  const pickTime = () => {
    if (Platform.OS !== 'android') return;
    const value = new Date();
    value.setHours(reminder.hour, reminder.minute, 0, 0);
    DateTimePickerAndroid.open({
      mode: 'time',
      value,
      onValueChange: (_event, date) => setTime(date.getHours(), date.getMinutes()),
    });
  };

  const toggleReminder = async () => {
    const ok = await setReminder({ ...reminder, enabled: !reminder.enabled });
    if (!ok && !reminder.enabled) {
      Alert.alert('Notifications are off', 'Allow notifications for this app in your phone settings.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.doneContent}>
      {words.length === 0 ? (
        <>
          <Text style={styles.doneTitle}>No cards yet</Text>
          <Text style={styles.doneText}>Words you save show up here as flashcards.</Text>
        </>
      ) : dueNow > 0 ? (
        <>
          <Text style={styles.doneTitle}>{dueNow} words to review</Text>
          <Button label="Start review" onPress={onStart} style={{ marginTop: spacing.lg }} />
        </>
      ) : (
        <>
          <Text style={styles.doneTitle}>
            {reviewedCount > 0 ? `Nice, ${reviewedCount} cards done` : 'All caught up'}
          </Text>
          <Text style={styles.doneText}>
            {upcoming.length > 0
              ? `Next review ${upcoming[0] === 1 ? 'tomorrow' : `in ${formatInterval(upcoming[0])}`}.`
              : 'Save a new word to get your next card.'}
          </Text>
        </>
      )}

      <View style={styles.reminderBox}>
        <Text style={styles.reminderTitle}>Daily reminder</Text>
        <View style={styles.reminderRow}>
          <Pressable onPress={() => nudgeTime(-STEP_MINUTES)} style={styles.stepper}>
            <Text style={styles.stepperText}>−</Text>
          </Pressable>
          <Pressable onPress={pickTime} accessibilityRole="button" accessibilityHint="Opens a time picker">
            <Text style={[styles.reminderTime, !reminder.enabled && { color: colors.muted }]}>
              {formatTime(reminder.hour, reminder.minute)}
            </Text>
          </Pressable>
          <Pressable onPress={() => nudgeTime(STEP_MINUTES)} style={styles.stepper}>
            <Text style={styles.stepperText}>+</Text>
          </Pressable>
        </View>
        <Button
          label={reminder.enabled ? 'Turn reminder off' : 'Turn reminder on'}
          variant="secondary"
          onPress={toggleReminder}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  progress: { fontSize: 14, color: colors.muted, textAlign: 'right', marginBottom: spacing.sm },
  card: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, marginBottom: spacing.lg },
  cardContent: { padding: spacing.xl, alignItems: 'stretch' },
  word: { fontSize: 36, fontWeight: '700', color: colors.text, textAlign: 'center', marginTop: spacing.xl },
  phonetic: { fontSize: 17, color: colors.muted, textAlign: 'center', marginTop: spacing.xs },
  speak: { color: colors.primary, textAlign: 'center', marginTop: spacing.md, fontSize: 15 },
  hint: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl * 2, fontSize: 15 },
  answer: { marginTop: spacing.xl, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.lg },
  grades: { flexDirection: 'row', gap: spacing.sm },
  gradeBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  gradeLabel: { fontSize: 15, fontWeight: '700' },
  gradeNext: { fontSize: 12, color: colors.muted, marginTop: 2 },
  doneContent: { paddingTop: spacing.xl * 2, paddingBottom: spacing.xl },
  doneTitle: { fontSize: 24, fontWeight: '700', color: colors.text, textAlign: 'center' },
  doneText: { fontSize: 15, color: colors.muted, textAlign: 'center', marginTop: spacing.sm },
  reminderBox: {
    marginTop: spacing.xl * 2,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  reminderTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  reminderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  reminderTime: { fontSize: 24, fontWeight: '600', color: colors.text, minWidth: 120, textAlign: 'center' },
  stepper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: { fontSize: 22, color: colors.primary, fontWeight: '600' },
});
