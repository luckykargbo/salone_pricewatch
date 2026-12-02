import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface SelectableRowProps {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
  type: 'radio' | 'checkbox';
  disabled?: boolean;
}

/** Radio or checkbox row; selection is conveyed by icon and state as well as colour. */
export const SelectableRow: React.FC<SelectableRowProps> = ({
  label,
  description,
  selected,
  onPress,
  type,
  disabled = false,
}) => {
  const theme = useTheme();
  const iconName =
    type === 'radio'
      ? selected
        ? 'radio-button-on'
        : 'radio-button-off'
      : selected
        ? 'checkbox'
        : 'square-outline';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={type}
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: selected, disabled }}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: theme.layout.minTouchTarget,
          paddingVertical: theme.spacing.xs,
          paddingHorizontal: theme.spacing.xs,
          borderRadius: theme.radius.sm,
          backgroundColor: pressed
            ? theme.colors.surfaceMuted
            : selected
              ? theme.colors.primarySoft
              : 'transparent',
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      <Ionicons
        name={iconName}
        size={22}
        color={selected ? theme.colors.primary : theme.colors.textMuted}
      />
      <View style={[styles.text, { marginLeft: theme.spacing.sm }]}>
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
          {label}
        </Text>
        {description ? (
          <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
            {description}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
  },
});
