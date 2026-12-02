import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { MessageKey, t } from '@/i18n';
import { useTheme } from '@/theme';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  optional?: boolean;
  error?: MessageKey | null;
  helperText?: string;
  rightElement?: React.ReactNode;
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  optional = false,
  error,
  helperText,
  rightElement,
  ...inputProps
}) => {
  const theme = useTheme();
  const visibleLabel = optional ? `${label} (optional)` : label;
  const message = error ? t(error) : null;

  return (
    <View>
      <Text
        style={[
          theme.typography.label,
          { color: theme.colors.textPrimary, marginBottom: theme.spacing.xxs },
        ]}
      >
        {visibleLabel}
      </Text>
      <View
        style={[
          styles.inputRow,
          {
            minHeight: theme.layout.minTouchTarget + 4,
            backgroundColor: theme.colors.surface,
            borderColor: message ? theme.colors.danger : theme.colors.borderStrong,
            borderRadius: theme.radius.md,
            paddingLeft: theme.spacing.sm,
          },
        ]}
      >
        <TextInput
          placeholderTextColor={theme.colors.textMuted}
          accessibilityLabel={visibleLabel}
          accessibilityHint={message ?? helperText}
          {...inputProps}
          style={[
            theme.typography.body,
            styles.input,
            { color: theme.colors.textPrimary, paddingRight: theme.spacing.sm },
          ]}
        />
        {rightElement}
      </View>
      {message ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[
            theme.typography.bodySmall,
            { color: theme.colors.danger, marginTop: theme.spacing.xxs },
          ]}
        >
          {message}
        </Text>
      ) : helperText ? (
        <Text
          style={[
            theme.typography.bodySmall,
            { color: theme.colors.textMuted, marginTop: theme.spacing.xxs },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
});
