import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface InlineNoticeProps {
  tone: 'info' | 'success' | 'warning' | 'danger';
  message: string;
}

const ICONS = {
  info: 'information-circle-outline',
  success: 'checkmark-circle-outline',
  warning: 'warning-outline',
  danger: 'alert-circle-outline',
} as const;

export const InlineNotice: React.FC<InlineNoticeProps> = ({ tone, message }) => {
  const theme = useTheme();
  const color = theme.colors[tone];

  return (
    <View
      accessible
      accessibilityRole={tone === 'danger' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      accessibilityLabel={message}
      style={[
        styles.row,
        {
          backgroundColor: theme.colors[`${tone}Soft`],
          borderRadius: theme.radius.md,
          padding: theme.spacing.sm,
        },
      ]}
    >
      <Ionicons name={ICONS[tone]} size={20} color={color} />
      <Text
        style={[
          theme.typography.bodySmall,
          styles.text,
          { color: theme.colors.textPrimary, marginLeft: theme.spacing.xs },
        ]}
      >
        {message}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  text: {
    flex: 1,
  },
});
