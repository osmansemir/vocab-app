import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { SenseList } from '../components/SenseList';
import { themedStyles, useTheme } from '../context/ThemeContext';
import { useWords } from '../context/WordsContext';
import { daysUntil, formatInterval } from '../lib/dates';
import { speakWord } from '../lib/speech';
import {
  dueWords,
  GRADES,
  hoardedMessage,
  previewInterval,
  reviewedToday,
  sessionPrompt,
  sessionQueue,
  titleLines,
  type Grade,
} from '../lib/srs';
import type { Sense } from '../lib/types';
import type { TabParamList } from '../navigation';
import { fonts, fontSize, radius, spacing } from '../theme';

const chest = require('../../assets/brand/chest.png');

const GRADE_LABEL: Record<Grade, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' };

/** Definitions shown on a card before tapping "Show all". */
const CARD_SENSES = 3;

type Props = BottomTabScreenProps<TabParamList, 'Review'>;

export function ReviewScreen({ route }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { words, gradeWord, ready, settings } = useWords();
  // The session's queue is fixed when it starts; "Again" cards go to the back once more.
  const [queue, setQueue] = useState<string[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const due = useMemo(() => dueWords(words, new Date()), [words]);

  useEffect(() => {
    if (ready && queue === null) setQueue(sessionQueue(words, new Date(), settings.maxCardsPerSession));
  }, [ready, words, queue, settings.maxCardsPerSession]);

  const currentId = queue?.[0];
  const current = words.find((w) => w.id === currentId);

  const startNewSession = () => {
    setQueue(sessionQueue(words, new Date(), settings.maxCardsPerSession));
    setReviewedCount(0);
    setRevealed(false);
  };

  // Opened from a reminder notification: start a fresh session.
  const startAt = route.params?.startAt;
  useEffect(() => {
    if (ready && startAt !== undefined) startNewSession();
    // Only when a new notification is opened, not on every words change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, startAt]);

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
      <ScrollView key={reviewedCount} style={styles.card} contentContainerStyle={styles.cardContent}>
        <Text
          style={styles.word}
          numberOfLines={titleLines(current.word)}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {current.word}
        </Text>
        {!!current.phonetic && <Text style={styles.phonetic}>{current.phonetic}</Text>}
        <Pressable onPress={() => speakWord(current.word, settings.pronunciation)}>
          <Text style={styles.speak}>🔊 Say it</Text>
        </Pressable>
        {revealed ? (
          <CardAnswer senses={current.senses} />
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
              <Text style={styles.gradeNext}>{formatInterval(previewInterval(current.srs, g, settings.pace))}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Button label="Show answer" onPress={() => setRevealed(true)} />
      )}
    </View>
  );
}

/** Mounted only while the answer is revealed, so every card starts collapsed. */
function CardAnswer({ senses }: { senses: Sense[] }) {
  const styles = useStyles();
  const [showAll, setShowAll] = useState(false);
  return (
    <View style={styles.answer}>
      <SenseList senses={senses} limit={showAll ? undefined : CARD_SENSES} />
      {!showAll && senses.length > CARD_SENSES && (
        <Button
          label={`Show all ${senses.length} definitions`}
          variant="secondary"
          onPress={() => setShowAll(true)}
        />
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
  const styles = useStyles();
  const { words, settings } = useWords();
  const now = new Date();
  const upcoming = words
    .map((w) => daysUntil(w.srs.dueDate, now))
    .filter((d) => d > 0)
    .sort((a, b) => a - b);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.doneContent}>
      <Image source={chest} style={styles.chest} accessibilityIgnoresInvertColors />
      <View style={styles.swoosh} />
      {words.length === 0 ? (
        <>
          <Text style={styles.doneTitle}>No cards yet</Text>
          <Text style={styles.doneText}>Words you save show up here as flashcards.</Text>
        </>
      ) : dueNow > 0 ? (
        <>
          <Text style={styles.doneTitle}>{sessionPrompt(dueNow, settings.maxCardsPerSession)}</Text>
          <Button label="Start review" onPress={onStart} style={{ marginTop: spacing.lg, alignSelf: 'stretch' }} />
        </>
      ) : (
        <>
          <Text style={styles.doneTitle}>
            {reviewedCount > 0 ? hoardedMessage(reviewedToday(words, now)) : 'All caught up'}
          </Text>
          <Text style={styles.doneText}>
            {upcoming.length > 0
              ? `Next review ${upcoming[0] === 1 ? 'tomorrow' : `in ${formatInterval(upcoming[0])}`}.`
              : 'Save a new word to get your next card.'}
          </Text>
        </>
      )}
    </ScrollView>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
    progress: { fontSize: fontSize.small, color: colors.muted, textAlign: 'right', marginBottom: spacing.sm },
    card: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, marginBottom: spacing.lg },
    cardContent: { padding: spacing.xl, alignItems: 'stretch' },
    word: {
      fontSize: fontSize.display,
      fontFamily: fonts.display,
      color: colors.text,
      textAlign: 'center',
      marginTop: spacing.xl,
    },
    phonetic: { fontSize: fontSize.body, color: colors.muted, textAlign: 'center', marginTop: spacing.xs },
    speak: { color: colors.primary, textAlign: 'center', marginTop: spacing.md, fontSize: fontSize.small },
    hint: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl * 2, fontSize: fontSize.small },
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
    gradeLabel: { fontSize: fontSize.body, fontFamily: fonts.display },
    gradeNext: { fontSize: fontSize.caption, color: colors.muted, marginTop: 2 },
    doneContent: { paddingTop: spacing.xl, paddingBottom: spacing.xl, alignItems: 'center' },
    chest: { width: 160, height: 113 },
    swoosh: {
      width: 120,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.gold,
      marginTop: spacing.sm,
      marginBottom: spacing.lg,
    },
    doneTitle: { fontSize: fontSize.title, fontFamily: fonts.display, color: colors.text, textAlign: 'center' },
    doneText: { fontSize: fontSize.small, color: colors.muted, textAlign: 'center', marginTop: spacing.sm },
  }),
);
