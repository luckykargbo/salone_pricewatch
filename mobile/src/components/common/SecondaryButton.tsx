import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';

export interface SecondaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'outline' | 'subtle' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  label,
  onPress,
  variant = 'outline',
  disabled = false,
  loading = false,
  fullWidth = true,
  leftIcon,
  rightIcon,
  style,
  accessibilityLabel,
  accessibilityHint,
  testID,
}) => {
  const theme = useTheme();
  const isDisabled = disabled || loading;

  const getBackground = (pressed: boolean): string => {
    if (variant === 'subtle') {
      return pressed ? theme.colors.border : theme.colors.primarySoft;
    }
    if (variant === 'ghost') {
      return pressed ? theme.colors.surfaceMuted : 'transparent';
    }
    return pressed ? theme.colors.surfaceMuted : theme.colors.surface;
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: theme.layout.minTouchTarget + 6,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
          borderRadius: theme.radius.md,
          backgroundColor: getBackground(pressed),
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor: isDisabled ? theme.colors.border : theme.colors.primary,
          opacity: isDisabled ? 0.55 : 1,
          width: fullWidth ? '100%' : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} size="small" />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={{ marginRight: theme.spacing.xs }}>{leftIcon}</View> : null}
          <Text
            style={[theme.typography.button, { color: theme.colors.primary }]}
            numberOfLines={1}
          >
            {label}
          </Text>
          {rightIcon ? <View style={{ marginLeft: theme.spacing.xs }}>{rightIcon}</View> : null}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
