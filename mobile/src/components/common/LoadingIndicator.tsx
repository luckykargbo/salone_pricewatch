import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface LoadingIndicatorProps {
  message?: string;
  size?: 'small' | 'large';
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const LoadingIndicator: React.FC<LoadingIndicatorProps> = ({
  message,
  size = 'large',
  fullScreen = false,
  style,
}) => {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message ?? 'Loading'}
      style={[
        styles.container,
        fullScreen && styles.fullScreen,
        { padding: theme.spacing.xl },
        style,
      ]}
    >
      <ActivityIndicator size={size} color={theme.colors.primary} />
      {message ? (
        <Text
          style={[
            theme.typography.bodySmall,
            styles.message,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
          ]}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreen: {
    flex: 1,
  },
  message: {
    textAlign: 'center',
  },
});
