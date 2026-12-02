import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, SalonePriceWatchLogo } from '@/components';
import { APP_IDENTITY } from '@/constants/app';
import { useTheme } from '@/theme';

import { getTimeOfDayGreeting } from '../utils';

export interface WelcomeHeaderProps {
  isAuthenticated: boolean;
  firstName: string | null;
  selectedDistrictName: string | null;
  unreadNotificationsCount: number | null;
  onPressNotifications: () => void;
  now?: Date;
}

export const WelcomeHeader: React.FC<WelcomeHeaderProps> = ({
  isAuthenticated,
  firstName,
  selectedDistrictName,
  unreadNotificationsCount,
  onPressNotifications,
  now,
}) => {
  const theme = useTheme();
  const greeting = getTimeOfDayGreeting(now);

  const headline =
    isAuthenticated && firstName
      ? `Welcome back, ${firstName}`
      : `Welcome to ${APP_IDENTITY.name}`;

  const districtLine = selectedDistrictName
    ? `Your district: ${selectedDistrictName}`
    : 'Coverage: All districts (Sierra Leone)';

  const hasUnread = typeof unreadNotificationsCount === 'number' && unreadNotificationsCount > 0;
  const unreadLabel =
    hasUnread && unreadNotificationsCount > 99 ? '99+' : String(unreadNotificationsCount ?? 0);

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.divider,
        },
      ]}
    >
      <View style={styles.accentBar}>
        <View style={[styles.accentSegment, { backgroundColor: theme.colors.saloneGreen }]} />
        <View style={[styles.accentSegment, { backgroundColor: theme.colors.saloneWhite }]} />
        <View style={[styles.accentSegment, { backgroundColor: theme.colors.saloneBlue }]} />
      </View>

      <View
        style={[
          styles.content,
          {
            paddingHorizontal: theme.layout.screenPaddingHorizontal,
            paddingVertical: theme.spacing.md,
          },
        ]}
      >
        <View style={styles.leftRow}>
          <SalonePriceWatchLogo size={42} variant="mark" />
          <View style={[styles.textColumn, { marginLeft: theme.spacing.sm }]}>
            <View style={styles.greetingRow}>
              <Text style={[theme.typography.caption, { color: theme.colors.secondary }]}>
                {greeting}
              </Text>
              {!isAuthenticated ? (
                <Badge
                  label="Guest"
                  variant="neutral"
                  style={{ marginLeft: theme.spacing.xs, paddingVertical: 2 }}
                />
              ) : null}
            </View>
            <Text
              style={[theme.typography.h3, { color: theme.colors.primary, marginTop: 2 }]}
              numberOfLines={1}
              accessibilityRole="header"
            >
              {headline}
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
              numberOfLines={1}
            >
              {districtLine}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onPressNotifications}
          accessibilityRole="button"
          accessibilityLabel={
            hasUnread
              ? `Open alerts and notifications, ${unreadNotificationsCount} unread`
              : 'Open alerts and notifications'
          }
          testID="home-notification-button"
          style={({ pressed }) => [
            styles.notificationButton,
            {
              minWidth: theme.layout.minTouchTarget,
              minHeight: theme.layout.minTouchTarget,
              borderRadius: theme.radius.full,
              backgroundColor: pressed ? theme.colors.border : theme.colors.primarySoft,
            },
          ]}
        >
          <Ionicons name="notifications-outline" size={22} color={theme.colors.primary} />
          {hasUnread ? (
            <View
              testID="home-notification-badge"
              style={[
                styles.unreadBadge,
                {
                  backgroundColor: theme.colors.danger,
                  borderColor: theme.colors.surface,
                  borderRadius: theme.radius.full,
                },
              ]}
            >
              <Text style={[styles.unreadText, { color: theme.colors.textInverse }]}>
                {unreadLabel}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
  },
  accentBar: {
    flexDirection: 'row',
    height: 3,
    width: '100%',
  },
  accentSegment: {
    flex: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  textColumn: {
    flex: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationButton: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
