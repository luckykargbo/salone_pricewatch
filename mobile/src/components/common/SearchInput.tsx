import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  editable?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChangeText,
  placeholder = 'Search...',
  editable = true,
  accessibilityLabel = 'Search input',
  style,
  testID,
}) => {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          minHeight: theme.layout.minTouchTarget + 2,
          backgroundColor: editable ? theme.colors.surface : theme.colors.surfaceMuted,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          paddingHorizontal: theme.spacing.sm,
        },
        style,
      ]}
    >
      <Ionicons
        name="search-outline"
        size={18}
        color={theme.colors.textMuted}
        style={{ marginRight: theme.spacing.xs }}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        editable={editable}
        returnKeyType="search"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        style={[
          theme.typography.body,
          styles.input,
          { color: theme.colors.textPrimary },
        ]}
      />
      {value.length > 0 && editable ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={8}
          style={styles.clearButton}
        >
          <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  input: {
    flex: 1,
    paddingVertical: 8,
  },
  clearButton: {
    minWidth: 28,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
