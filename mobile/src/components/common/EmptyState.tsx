import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { SecondaryButton } from './SecondaryButton';

export interface EmptyStateProps {
  title: string;
  description: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  iconName = 'information-circle-outline',
  actionLabel,
  onAction,
  style,
}) => {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.xl,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: theme.colors.primarySoft,
            borderRadius: theme.radius.full,
            marginBottom: theme.spacing.md,
          },
        ]}
      >
        <Ionicons name={iconName} size={28} color={theme.colors.primary} />
      </View>
      <Text
        style={[theme.typography.subtitle, styles.textCenter, { color: theme.colors.textPrimary }]}
      >
        {title}
      </Text>
      <Text
        style={[
          theme.typography.bodySmall,
          styles.textCenter,
          { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
        ]}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: theme.spacing.md, width: '100%' }}>
          <SecondaryButton label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  iconCircle: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCenter: {
    textAlign: 'center',
  },
});
