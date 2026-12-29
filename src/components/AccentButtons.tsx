import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { themedStyles } from '../context/ThemeContext';
import { useWords } from '../context/WordsContext';
import type { Pronunciation } from '../lib/settings';
import { accentOrder, speakWord } from '../lib/speech';
import { fontSize, radius, spacing } from '../theme';

const ACCENT_LABEL: Record<Pronunciation, string> = { 'en-US': 'US', 'en-GB': 'UK' };

type Props = { word: string; align?: ViewStyle['alignItems']; style?: ViewStyle };

/** US and UK buttons side by side, the accent chosen in Settings first. */
export function AccentButtons({ word, align = 'flex-start', style }: Props) {
  const styles = useStyles();
  const { settings } = useWords();
  const [missing, setMissing] = useState<Pronunciation | null>(null);

  const say = async (accent: Pronunciation) => {
    const found = await speakWord(word, accent);
    setMissing(found ? null : accent);
  };

  return (
    <View style={[{ alignItems: align }, style]}>
      <View style={styles.row}>
        {accentOrder(settings.pronunciation).map((accent) => (
          <Pressable
            key={accent}
            accessibilityRole="button"
            accessibilityLabel={`Say the word in a ${ACCENT_LABEL[accent]} accent`}
            onPress={() => say(accent)}
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.label}>🔊 {ACCENT_LABEL[accent]}</Text>
          </Pressable>
        ))}
      </View>
      {missing && (
        <Text style={styles.missing}>
          No {ACCENT_LABEL[missing]} voice found on this phone, so you heard its default voice.
        </Text>
      )}
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: spacing.sm },
    button: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
    },
    label: { color: colors.primary, fontWeight: '600', fontSize: fontSize.small },
    missing: { color: colors.muted, fontSize: fontSize.caption, marginTop: spacing.sm },
  }),
);
