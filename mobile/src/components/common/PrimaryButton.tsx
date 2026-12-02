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

export interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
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

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  label,
  onPress,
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
          backgroundColor: isDisabled
            ? theme.colors.borderStrong
            : pressed
              ? theme.colors.primaryDark
              : theme.colors.primary,
          width: fullWidth ? '100%' : undefined,
        },
        !isDisabled && theme.shadows.sm,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.textOnPrimary} size="small" />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={{ marginRight: theme.spacing.xs }}>{leftIcon}</View> : null}
          <Text
            style={[theme.typography.button, { color: theme.colors.textOnPrimary }]}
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
