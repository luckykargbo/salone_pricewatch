import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { BadgeVariant } from '@/types';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  leftIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  leftIcon,
  style,
}) => {
  const theme = useTheme();

  const toneMap: Record<BadgeVariant, { bg: string; text: string }> = {
    primary: { bg: theme.colors.primarySoft, text: theme.colors.primary },
    secondary: { bg: theme.colors.secondarySoft, text: theme.colors.secondary },
    accent: { bg: theme.colors.accentSoft, text: theme.colors.accent },
    success: { bg: theme.colors.successSoft, text: theme.colors.success },
    warning: { bg: theme.colors.warningSoft, text: theme.colors.warning },
    danger: { bg: theme.colors.dangerSoft, text: theme.colors.danger },
    neutral: { bg: theme.colors.surfaceMuted, text: theme.colors.textSecondary },
  };

  const tone = toneMap[variant];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: tone.bg,
          borderRadius: theme.radius.full,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xxs,
        },
        style,
      ]}
    >
      {leftIcon ? <View style={{ marginRight: theme.spacing.xxs }}>{leftIcon}</View> : null}
      <Text style={[theme.typography.caption, { color: tone.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});
