import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { themedStyles } from '../context/ThemeContext';
import type { Sense } from '../lib/types';
import { fonts, fontSize, spacing } from '../theme';

/** Definitions grouped by part of speech, each with its example sentence. */
export function SenseList({ senses, limit }: { senses: Sense[]; limit?: number }) {
  const styles = useStyles();
  const shown = limit ? senses.slice(0, limit) : senses;
  const groups: { partOfSpeech: string; senses: Sense[] }[] = [];
  for (const sense of shown) {
    const last = groups[groups.length - 1];
    if (last && last.partOfSpeech === sense.partOfSpeech) last.senses.push(sense);
    else groups.push({ partOfSpeech: sense.partOfSpeech, senses: [sense] });
  }

  return (
    <View>
      {groups.map((group, gi) => (
        <View key={gi} style={styles.group}>
          {!!group.partOfSpeech && <Text style={styles.pos}>{group.partOfSpeech}</Text>}
          {group.senses.map((sense, i) => (
            <View key={i} style={styles.sense}>
              <Text style={styles.definition}>
                {i + 1}. {sense.definition}
              </Text>
              {!!sense.example && <Text style={styles.example}>“{sense.example}”</Text>}
              {sense.synonyms.length > 0 && (
                <Text style={styles.synonyms}>Similar: {sense.synonyms.join(', ')}</Text>
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    group: { marginBottom: spacing.lg },
    pos: {
      fontSize: fontSize.caption,
      fontFamily: fonts.display,
      color: colors.goldDeep,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginBottom: spacing.sm,
    },
    sense: { marginBottom: spacing.md },
    definition: { fontSize: fontSize.body, lineHeight: 23, color: colors.text },
    example: { fontSize: fontSize.small, lineHeight: 21, color: colors.muted, fontStyle: 'italic', marginTop: 4 },
    synonyms: { fontSize: fontSize.caption, color: colors.muted, marginTop: 4 },
  }),
);
