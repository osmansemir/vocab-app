import React from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { themedStyles, useTheme } from '../context/ThemeContext';
import { fonts, fontSize, radius, spacing } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({ label, onPress, variant = 'primary', disabled, style }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const filled = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        filled ? styles.primary : styles.outline,
        variant === 'danger' && { borderColor: colors.danger },
        (pressed || disabled) && { opacity: 0.6 },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: filled ? colors.onPrimary : variant === 'danger' ? colors.danger : colors.primary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    base: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.md,
      alignItems: 'center',
      borderWidth: 1.5,
    },
    primary: { backgroundColor: colors.primary, borderColor: colors.primary },
    outline: { backgroundColor: 'transparent', borderColor: colors.primary },
    label: { fontSize: fontSize.body, fontFamily: fonts.displaySemi },
  }),
);
