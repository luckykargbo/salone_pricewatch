import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface AppCardProps {
  children: React.ReactNode;
  variant?: 'elevated' | 'outlined' | 'tinted';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  variant = 'elevated',
  onPress,
  style,
  accessibilityLabel,
}) => {
  const theme = useTheme();

  const cardStyle: ViewStyle = {
    backgroundColor: variant === 'tinted' ? theme.colors.primarySoft : theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.layout.cardPadding,
    borderWidth: variant === 'outlined' || variant === 'elevated' ? 1 : 0,
    borderColor: theme.colors.border,
  };

  const elevationStyle = variant === 'elevated' ? theme.shadows.sm : theme.shadows.none;

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          cardStyle,
          elevationStyle,
          pressed && styles.pressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, elevationStyle, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.92,
  },
});
