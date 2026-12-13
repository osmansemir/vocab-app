import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Sense } from '../lib/types';
import { colors, spacing } from '../theme';

/** Definitions grouped by part of speech, each with its example sentence. */
export function SenseList({ senses, limit }: { senses: Sense[]; limit?: number }) {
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

const styles = StyleSheet.create({
  group: { marginBottom: spacing.lg },
  pos: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
  },
  sense: { marginBottom: spacing.md },
  definition: { fontSize: 16, lineHeight: 23, color: colors.text },
  example: { fontSize: 15, lineHeight: 21, color: colors.muted, fontStyle: 'italic', marginTop: 4 },
  synonyms: { fontSize: 13, color: colors.muted, marginTop: 4 },
});
