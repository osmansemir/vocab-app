import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../components/Button';
import { WordOfDayCard } from '../components/WordOfDayCard';
import { themedStyles, useTheme } from '../context/ThemeContext';
import { useWords } from '../context/WordsContext';
import { useWordOfDay } from '../hooks/useWordOfDay';
import { normalizeQuery } from '../lib/dictionary';
import {
  fetchSuggestions,
  MIN_SUGGESTION_LENGTH,
  mergeSuggestions,
  type RemoteSuggestions,
} from '../lib/suggestions';
import type { WordStackParamList } from '../navigation';
import { fonts, fontSize, radius, spacing } from '../theme';

/** How long typing has to pause before suggestions are fetched. */
const SUGGESTION_DELAY_MS = 250;

type Props = NativeStackScreenProps<WordStackParamList, 'SearchHome'>;

export function SearchScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [query, setQuery] = useState('');
  const { words } = useWords();
  const recent = words.slice(0, 5);
  const wordOfDay = useWordOfDay();

  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<RemoteSuggestions>({ query: '', words: [] });
  const typed = normalizeQuery(query);
  const suggestions = open ? mergeSuggestions(typed, words.map((w) => w.word), remote) : [];

  useEffect(() => {
    if (!open || typed.length < MIN_SUGGESTION_LENGTH) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const found = await fetchSuggestions(typed);
      if (!cancelled) setRemote({ query: typed, words: found });
    }, SUGGESTION_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, typed]);

  const type = (text: string) => {
    setQuery(text);
    setOpen(true);
  };

  const openWord = (word: string) => {
    setOpen(false);
    navigation.navigate('WordDetail', { word });
  };

  const submit = () => {
    if (typed) openWord(typed);
  };

  const choose = (word: string) => {
    setQuery(word);
    openWord(word);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Look up a word</Text>
      <Text style={styles.subtitle}>Found a new word? Search it, then save it to review later.</Text>
      <TextInput
        value={query}
        onChangeText={type}
        onSubmitEditing={submit}
        placeholder="e.g. serendipity"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
      />
      {suggestions.length > 0 && (
        <ScrollView style={styles.suggestions} keyboardShouldPersistTaps="handled">
          {suggestions.map(({ word, saved }) => (
            <Pressable
              key={word}
              accessibilityRole="button"
              onPress={() => choose(word)}
              style={({ pressed }) => [styles.suggestion, pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.suggestionWord} numberOfLines={1}>
                {word}
              </Text>
              {saved && <Text style={styles.savedTag}>Saved</Text>}
            </Pressable>
          ))}
        </ScrollView>
      )}
      <Button label="Search" onPress={submit} disabled={!query.trim()} />

      {suggestions.length === 0 && wordOfDay && (
        <WordOfDayCard
          word={wordOfDay.word}
          level={wordOfDay.level}
          entry={wordOfDay.entry}
          saved={wordOfDay.saved}
          lookupFailed={wordOfDay.lookupFailed}
          onOpen={() => openWord(wordOfDay.word)}
          onShuffle={wordOfDay.shuffle}
        />
      )}

      {suggestions.length === 0 && recent.length > 0 && (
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
    // Shows four and a half rows, so it's clear the list scrolls.
    suggestions: {
      flexGrow: 0,
      maxHeight: 198,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: radius.md,
      marginBottom: spacing.md,
    },
    suggestion: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
    },
    suggestionWord: { flexShrink: 1, fontSize: fontSize.body, color: colors.text },
    savedTag: { fontSize: fontSize.caption, fontWeight: '600', color: colors.primary },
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
