import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { themedStyles, useTheme } from '../context/ThemeContext';
import { useWords } from '../context/WordsContext';
import { dueLabel } from '../lib/dates';
import { isDue } from '../lib/srs';
import type { WordStackParamList } from '../navigation';
import { fonts, fontSize, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<WordStackParamList, 'WordsHome'>;

export function WordsScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { words } = useWords();
  const [filter, setFilter] = useState('');
  const now = new Date();

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const list = f
      ? words.filter(
          (w) => w.id.includes(f) || w.senses.some((s) => s.definition.toLowerCase().includes(f)),
        )
      : words;
    return [...list].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }, [words, filter]);

  if (words.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No saved words yet</Text>
        <Text style={styles.emptyText}>Search a word and tap “Save word” to add it here.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TextInput
        value={filter}
        onChangeText={setFilter}
        placeholder={`Filter ${words.length} words`}
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.filter}
      />
      <FlatList
        data={shown}
        keyExtractor={(w) => w.id}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate('WordDetail', { word: item.word })}
          >
            <View style={styles.rowTop}>
              <Text style={styles.word}>{item.word}</Text>
              <Text style={[styles.due, isDue(item, now) && styles.dueNow]}>
                {dueLabel(item.srs.dueDate, now)}
              </Text>
            </View>
            <Text style={styles.def} numberOfLines={2}>
              {item.senses[0]?.definition}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
    filter: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      fontSize: fontSize.body,
      color: colors.text,
      marginVertical: spacing.md,
    },
    row: {
      backgroundColor: colors.card,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.sm,
    },
    rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    word: { fontSize: fontSize.heading, fontFamily: fonts.displaySemi, color: colors.text, flexShrink: 1 },
    due: { fontSize: fontSize.caption, color: colors.muted, marginLeft: spacing.sm },
    dueNow: { color: colors.goldDeep, fontWeight: '700' },
    def: { fontSize: fontSize.small, color: colors.muted, marginTop: 4, lineHeight: 20 },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
      backgroundColor: colors.background,
    },
    emptyTitle: { fontSize: fontSize.title, fontFamily: fonts.display, color: colors.text },
    emptyText: { fontSize: fontSize.small, color: colors.muted, marginTop: spacing.sm, textAlign: 'center' },
  }),
);
