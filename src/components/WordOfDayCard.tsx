import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { themedStyles } from '../context/ThemeContext';
import type { WordEntry } from '../lib/types';
import type { WordLevel } from '../lib/wordLevels';
import { fonts, fontSize, radius, spacing } from '../theme';

type Props = {
  word: string;
  level: WordLevel;
  entry?: WordEntry;
  saved: boolean;
  lookupFailed: boolean;
  onOpen: () => void;
  onShuffle: () => void;
};

export function WordOfDayCard({ word, level, entry, saved, lookupFailed, onOpen, onShuffle }: Props) {
  const styles = useStyles();
  const definition =
    entry?.senses[0]?.definition ?? (lookupFailed ? 'Couldn’t load the definition.' : 'Looking it up…');
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Word of the day</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show another word"
          onPress={onShuffle}
          hitSlop={8}
          style={({ pressed }) => [styles.shuffle, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.shuffleText}>🔀 Shuffle</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={onOpen} style={({ pressed }) => pressed && { opacity: 0.6 }}>
        <View style={styles.wordRow}>
          <Text style={styles.word} numberOfLines={1}>
            {word}
          </Text>
          <Text style={styles.tag}>{saved ? `${level} · Saved` : level}</Text>
        </View>
        <Text style={styles.definition} numberOfLines={2}>
          {definition}
        </Text>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.xl },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: {
      fontSize: fontSize.caption,
      fontFamily: fonts.display,
      color: colors.goldDeep,
      textTransform: 'uppercase',
    },
    shuffle: { paddingVertical: spacing.xs },
    shuffleText: { fontSize: fontSize.small, fontWeight: '600', color: colors.primary },
    wordRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, marginTop: spacing.xs },
    word: { flexShrink: 1, fontSize: fontSize.title, fontFamily: fonts.display, color: colors.text },
    tag: { fontSize: fontSize.caption, fontWeight: '600', color: colors.primary },
    // Two lines tall even while loading, so the page doesn't jump.
    definition: { fontSize: fontSize.small, lineHeight: 20, minHeight: 40, color: colors.muted, marginTop: 2 },
  }),
);
