import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { themedStyles, useTheme } from '../context/ThemeContext';
import { useWords } from '../context/WordsContext';
import { normalizeQuery } from '../lib/dictionary';
import type { WordStackParamList } from '../navigation';
import { fonts, fontSize, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<WordStackParamList, 'SearchHome'>;

export function SearchScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [query, setQuery] = useState('');
  const { words } = useWords();
  const recent = words.slice(0, 5);

  const submit = () => {
    const word = normalizeQuery(query);
    if (!word) return;
    navigation.navigate('WordDetail', { word });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Look up a word</Text>
      <Text style={styles.subtitle}>Found a new word? Search it, then save it to review later.</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={submit}
        placeholder="e.g. serendipity"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
      />
      <Button label="Search" onPress={submit} disabled={!query.trim()} />

      {recent.length > 0 && (
        <>
          <Text style={styles.section}>Recently saved</Text>
          <FlatList
            data={recent}
            keyExtractor={(w) => w.id}
            renderItem={({ item }) => (
              <Pressable
                style={styles.recent}
                onPress={() => navigation.navigate('WordDetail', { word: item.word })}
              >
                <Text style={styles.recentWord}>{item.word}</Text>
                <Text style={styles.recentDef} numberOfLines={1}>
                  {item.senses[0]?.definition}
                </Text>
              </Pressable>
            )}
          />
        </>
      )}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
    title: { fontSize: fontSize.title, fontFamily: fonts.display, color: colors.text, marginTop: spacing.sm },
    subtitle: { fontSize: fontSize.small, color: colors.muted, marginTop: spacing.xs, marginBottom: spacing.lg },
    input: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      fontSize: fontSize.heading,
      color: colors.text,
      marginBottom: spacing.md,
    },
    section: {
      fontSize: fontSize.caption,
      fontFamily: fonts.display,
      color: colors.goldDeep,
      textTransform: 'uppercase',
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
    recent: {
      backgroundColor: colors.card,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.sm,
    },
    recentWord: { fontSize: fontSize.body, fontFamily: fonts.displaySemi, color: colors.text },
    recentDef: { fontSize: fontSize.small, color: colors.muted, marginTop: 2 },
  }),
);
