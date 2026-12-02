import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

import { AppCard } from '../common/AppCard';

export interface StatusCardProps {
  tone: 'primary' | 'success' | 'warning' | 'danger';
  iconName: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  children?: React.ReactNode;
}

/** Headline card shared by every authentication outcome (instructions, success, failure). */
export const StatusCard: React.FC<StatusCardProps> = ({
  tone,
  iconName,
  title,
  description,
  children,
}) => {
  const theme = useTheme();

  return (
    <AppCard variant="elevated">
      <View style={styles.header}>
        <View
          style={[
            styles.icon,
            {
              backgroundColor: theme.colors[`${tone}Soft`],
              borderRadius: theme.radius.full,
              marginBottom: theme.spacing.md,
            },
          ]}
        >
          <Ionicons name={iconName} size={28} color={theme.colors[tone]} />
        </View>
        <Text
          accessibilityRole="header"
          style={[theme.typography.h3, styles.center, { color: theme.colors.primary }]}
        >
          {title}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={[
            theme.typography.body,
            styles.center,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          {description}
        </Text>
      </View>
      {children ? (
        <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.lg }}>{children}</View>
      ) : null}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
  },
  icon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
});
