import React from 'react';
import { Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  variant?: 'default' | 'surface' | 'subtle';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  variant = 'default',
  disabled = false,
  style,
  testID,
}) => {
  const theme = useTheme();

  const getBackground = (pressed: boolean): string => {
    if (variant === 'surface') {
      return pressed ? theme.colors.surfaceMuted : theme.colors.surface;
    }
    if (variant === 'subtle') {
      return pressed ? theme.colors.border : theme.colors.primarySoft;
    }
    return pressed ? theme.colors.surfaceMuted : 'transparent';
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          minWidth: theme.layout.minTouchTarget,
          minHeight: theme.layout.minTouchTarget,
          borderRadius: theme.radius.full,
          backgroundColor: getBackground(pressed),
          borderWidth: variant === 'surface' ? 1 : 0,
          borderColor: theme.colors.border,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
