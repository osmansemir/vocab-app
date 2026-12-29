import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { themedStyles } from '../context/ThemeContext';
import { fonts, fontSize, spacing } from '../theme';

const chest = require('../../assets/brand/chest.png');

/** The chest and the app's name, for the header of the first screen. Drawn as text so it suits both themes. */
export function LogoTitle() {
  const styles = useStyles();
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Vocahoarder">
      <Image source={chest} style={styles.chest} resizeMode="contain" />
      {/* The header's height is fixed, so very large text settings are capped. */}
      <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        Voca<Text style={styles.accent}>hoarder</Text>
      </Text>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    // Same proportions as the image (600 x 422).
    chest: { width: 51, height: 36 },
    name: { fontSize: fontSize.title, fontFamily: fonts.display, color: colors.text },
    accent: { color: colors.goldDeep },
  }),
);
