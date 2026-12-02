import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { PrimaryButton } from './PrimaryButton';

export interface ErrorStateProps {
  title?: string;
  description: string;
  retryLabel?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  description,
  retryLabel = 'Try Again',
  onRetry,
  style,
}) => {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.dangerSoft,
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
            backgroundColor: theme.colors.dangerSoft,
            borderRadius: theme.radius.full,
            marginBottom: theme.spacing.md,
          },
        ]}
      >
        <Ionicons name="alert-circle-outline" size={28} color={theme.colors.danger} />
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
      {onRetry ? (
        <View style={{ marginTop: theme.spacing.md, width: '100%' }}>
          <PrimaryButton label={retryLabel} onPress={onRetry} />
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
