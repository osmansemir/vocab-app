import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AccentButtons } from '../components/AccentButtons';
import { Button } from '../components/Button';
import { SenseList } from '../components/SenseList';
import { themedStyles, useTheme } from '../context/ThemeContext';
import { useWords } from '../context/WordsContext';
import { dueLabel } from '../lib/dates';
import { titleLines } from '../lib/srs';
import { lookUpWord, webSearchUrl, WordNotFoundError } from '../lib/dictionary';
import type { WordEntry } from '../lib/types';
import { wordId } from '../lib/wordId';
import type { WordStackParamList } from '../navigation';
import { fonts, fontSize, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<WordStackParamList, 'WordDetail'>;

const searchWeb = (word: string) =>
  Linking.openURL(webSearchUrl(word)).catch(() =>
    Alert.alert('Couldn’t open your browser', 'Please try again.'),
  );

export function WordDetailScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { word } = route.params;
  const { getWord, addWord, removeWord } = useWords();
  const saved = getWord(word);

  const [fetched, setFetched] = useState<WordEntry | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(!saved);

  useEffect(() => {
    navigation.setOptions({ title: word });
    // Saved words are read from the phone, so they open offline.
    if (saved) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    lookUpWord(word)
      .then((entry) => !cancelled && setFetched(entry))
      .catch((e: Error) => !cancelled && setError(e))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word]);

  const entry: WordEntry | null = saved ?? fetched;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!entry) {
    return (
      <View style={styles.center}>
        {error instanceof WordNotFoundError ? (
          <>
            <Text style={styles.errorTitle}>Sorry about that!</Text>
            <Text style={styles.errorText}>
              Our dictionaries don’t have “{word}”. You can look it up on Google instead.
            </Text>
            <Button label="Search on Google" onPress={() => searchWeb(word)} />
          </>
        ) : (
          <>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorText}>{error?.message}</Text>
          </>
        )}
        <Button label="Back to search" variant="secondary" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const confirmRemove = () =>
    Alert.alert('Remove word?', `"${entry.word}" and its review history will be deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeWord(wordId(entry.word)) },
    ]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text
          style={styles.word}
          numberOfLines={titleLines(entry.word)}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {entry.word}
        </Text>
        {!!entry.phonetic && <Text style={styles.phonetic}>{entry.phonetic}</Text>}
        <AccentButtons word={entry.word} style={{ marginTop: spacing.md }} />
      </View>

      {saved ? (
        <View style={styles.savedBox}>
          <Text style={styles.savedText}>Saved · {dueLabel(saved.srs.dueDate, new Date())}</Text>
          <Pressable onPress={confirmRemove}>
            <Text style={styles.remove}>Remove</Text>
          </Pressable>
        </View>
      ) : (
        <Button label="Save word" onPress={() => addWord(entry)} style={{ marginBottom: spacing.lg }} />
      )}

      <SenseList senses={entry.senses} />
      <Text style={styles.credit}>
        {entry.source === 'wiktionary'
          ? 'Definitions from Wiktionary (CC BY-SA 4.0).'
          : 'Definitions from Wiktionary via the Free Dictionary API.'}
      </Text>
    </ScrollView>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
      backgroundColor: colors.background,
      gap: spacing.md,
    },
    header: { marginBottom: spacing.lg },
    word: { fontSize: fontSize.display, fontFamily: fonts.display, color: colors.text },
    phonetic: { fontSize: fontSize.body, color: colors.muted, marginTop: 2 },
    savedBox: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      borderRadius: radius.md,
      padding: spacing.md,
      marginBottom: spacing.lg,
    },
    savedText: { color: colors.primary, fontWeight: '600', fontSize: fontSize.small },
    remove: { color: colors.danger, fontWeight: '600', fontSize: fontSize.small },
    errorTitle: { fontSize: fontSize.title, fontFamily: fonts.display, color: colors.text },
    errorText: { fontSize: fontSize.small, color: colors.muted, textAlign: 'center' },
    credit: { fontSize: fontSize.caption, color: colors.muted, marginTop: spacing.lg },
  }),
);
