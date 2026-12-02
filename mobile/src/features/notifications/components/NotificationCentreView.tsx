import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppCard,
  AppHeader,
  Badge,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingIndicator,
  SecondaryButton,
} from '@/components';
import { formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { BadgeVariant } from '@/types';
import {
  NotificationCategory,
  NotificationFilterTab,
  NotificationItem,
  NotificationsFetchMeta,
} from '@/types/notifications';

export interface NotificationCentreViewProps {
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  items: readonly NotificationItem[];
  unreadCount: number;
  activeTab: NotificationFilterTab;
  meta: NotificationsFetchMeta | null;
  isAuthenticated: boolean;
  isRefreshing: boolean;
  onBack: () => void;
  onChangeTab: (tab: NotificationFilterTab) => void;
  onPressNotification: (item: NotificationItem) => void;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDismiss: (id: string) => void;
  onOpenPreferences: () => void;
  onOpenSubscriptions: () => void;
  onSignIn: () => void;
  onRefresh: () => void;
  onRetry: () => void;
}

const FILTER_TABS: readonly { value: NotificationFilterTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
];

function getCategoryMeta(category: NotificationCategory): {
  label: string;
  variant: BadgeVariant;
  icon: keyof typeof Ionicons.glyphMap;
} {
  switch (category) {
    case 'COMMODITY_PRICE_ALERT':
      return { label: 'Price Alert', variant: 'secondary', icon: 'pricetag-outline' };
    case 'PRICE_MOVEMENT_ALERT':
      return { label: 'Price Movement', variant: 'accent', icon: 'trending-up-outline' };
    case 'GOVERNMENT_ANNOUNCEMENT':
      return { label: 'Official Notice', variant: 'primary', icon: 'megaphone-outline' };
    case 'MARKET_DISTRICT_UPDATE':
      return { label: 'Market Update', variant: 'success', icon: 'location-outline' };
    case 'SYSTEM':
      return { label: 'Service Update', variant: 'neutral', icon: 'information-circle-outline' };
  }
}

const PAGE_SIZE = 12;

export const NotificationCentreView: React.FC<NotificationCentreViewProps> = ({
  status,
  errorMessage,
  items,
  unreadCount,
  activeTab,
  meta,
  isAuthenticated,
  isRefreshing,
  onBack,
  onChangeTab,
  onPressNotification,
  onMarkAsRead,
  onMarkAllAsRead,
  onDismiss,
  onOpenPreferences,
  onOpenSubscriptions,
  onSignIn,
  onRefresh,
  onRetry,
}) => {
  const theme = useTheme();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const pagedItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <AppHeader
        title="Notifications"
        subtitle={
          unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'Verified alerts & updates'
        }
        onBack={onBack}
        showBrandAccent
        rightAction={
          <IconButton
            icon={<Ionicons name="options-outline" size={20} color={theme.colors.primary} />}
            onPress={onOpenPreferences}
            accessibilityLabel="Open Notification Preferences"
            variant="subtle"
            testID="notifications-open-preferences"
          />
        }
      />

      {status === 'loading' ? (
        <LoadingIndicator fullScreen message="Loading notifications..." />
      ) : status === 'error' ? (
        <View
          style={[
            styles.centered,
            { paddingHorizontal: theme.layout.screenPaddingHorizontal },
          ]}
        >
          <ErrorState
            title="Unable to Load Notifications"
            description={errorMessage ?? 'Could not load notifications right now.'}
            onRetry={onRetry}
          />
        </View>
      ) : (
        <FlatList
          data={pagedItems}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingVertical: theme.spacing.md,
              paddingBottom: theme.spacing['2xl'],
              gap: theme.spacing.sm,
            },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          ListHeaderComponent={
            <View style={{ gap: theme.spacing.sm, marginBottom: theme.spacing.xs }}>
              {meta?.isCached ? (
                <View
                  testID="notifications-cache-banner"
                  style={[
                    styles.banner,
                    {
                      backgroundColor: theme.colors.warningSoft,
                      borderColor: theme.colors.warning,
                      borderRadius: theme.radius.md,
                      padding: theme.spacing.sm,
                    },
                  ]}
                >
                  <Ionicons
                    name="cloud-offline-outline"
                    size={18}
                    color={theme.colors.warning}
                    style={{ marginRight: theme.spacing.xs }}
                  />
                  <Text style={[theme.typography.caption, { color: theme.colors.warning, flex: 1 }]}>
                    Showing cached notifications (offline). Last synced:{' '}
                    {formatShortDate(meta.lastUpdatedAt)}. New alerts cannot arrive while offline.
                  </Text>
                </View>
              ) : null}

              {!isAuthenticated ? (
                <AppCard variant="tinted" style={{ gap: theme.spacing.xs }}>
                  <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                    Guest Mode — Public Alerts Only
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Sign in to save commodity subscriptions, custom price thresholds, and quiet
                    hours across devices.
                  </Text>
                  <SecondaryButton
                    label="Sign In for Personal Alerts"
                    variant="outline"
                    onPress={onSignIn}
                    testID="notifications-guest-signin"
                  />
                </AppCard>
              ) : (
                <View style={[styles.quickActionsRow, { gap: theme.spacing.xs }]}>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      label="Subscriptions"
                      variant="subtle"
                      onPress={onOpenSubscriptions}
                      testID="notifications-open-subscriptions"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      label="Preferences"
                      variant="outline"
                      onPress={onOpenPreferences}
                    />
                  </View>
                </View>
              )}

              {/* All / Unread / Read tabs + Mark All Read */}
              <View style={styles.tabsRow}>
                <View style={[styles.tabsGroup, { gap: theme.spacing.xs }]}>
                  {FILTER_TABS.map((tab) => {
                    const active = activeTab === tab.value;
                    return (
                      <Pressable
                        key={tab.value}
                        onPress={() => onChangeTab(tab.value)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        testID={`notifications-tab-${tab.value}`}
                        style={[
                          styles.tabChip,
                          {
                            borderRadius: theme.radius.full,
                            backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                            borderColor: active ? theme.colors.primary : theme.colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            theme.typography.caption,
                            {
                              color: active ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                              fontWeight: theme.fontWeights.semibold,
                            },
                          ]}
                        >
                          {tab.label}
                          {tab.value === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {unreadCount > 0 ? (
                  <Pressable
                    onPress={onMarkAllAsRead}
                    accessibilityRole="button"
                    accessibilityLabel="Mark all notifications as read"
                    testID="notifications-mark-all-read"
                    hitSlop={8}
                    style={styles.markAllBtn}
                  >
                    <Text style={[theme.typography.caption, { color: theme.colors.secondary }]}>
                      Mark all read
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          }
          renderItem={({ item }) => {
            const cat = getCategoryMeta(item.category);
            return (
              <AppCard
                variant={item.isRead ? 'outlined' : 'elevated'}
                onPress={() => onPressNotification(item)}
                accessibilityLabel={`${item.isRead ? 'Read' : 'Unread'} ${cat.label}: ${item.title}`}
              >
                <View testID={`notification-item-${item.id}`} style={{ gap: theme.spacing.xs }}>
                  <View style={styles.itemHeader}>
                    <View style={styles.badgeGroup}>
                      <Badge
                        label={cat.label}
                        variant={cat.variant}
                        leftIcon={<Ionicons name={cat.icon} size={12} color={theme.colors.primary} />}
                      />
                      <Badge
                        label={item.isRead ? 'Read' : 'Unread'}
                        variant={item.isRead ? 'neutral' : 'accent'}
                      />
                    </View>
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      {formatShortDate(item.createdAt)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      theme.typography.subtitle,
                      {
                        color: item.isRead ? theme.colors.textSecondary : theme.colors.primary,
                      },
                    ]}
                  >
                    {item.title}
                  </Text>

                  <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                    {item.message}
                  </Text>

                  {item.relatedCommodityName ||
                  item.relatedDistrictName ||
                  item.announcementStatusLabel ? (
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      {[
                        item.relatedCommodityName,
                        item.relatedMarketName,
                        item.relatedDistrictName,
                        item.announcementStatusLabel,
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </Text>
                  ) : null}

                  <View style={styles.itemFooter}>
                    {!item.isRead ? (
                      <Pressable
                        onPress={() => onMarkAsRead(item.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Mark ${item.title} as read`}
                        testID={`mark-read-${item.id}`}
                        hitSlop={8}
                      >
                        <Text style={[theme.typography.caption, { color: theme.colors.secondary }]}>
                          Mark as read
                        </Text>
                      </Pressable>
                    ) : (
                      <View />
                    )}

                    <Pressable
                      onPress={() => onDismiss(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Dismiss ${item.title}`}
                      testID={`dismiss-${item.id}`}
                      hitSlop={8}
                    >
                      <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
                        Dismiss
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </AppCard>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              iconName="notifications-off-outline"
              title={
                activeTab === 'unread'
                  ? 'No Unread Notifications'
                  : 'No Notifications Available Yet'
              }
              description={
                activeTab === 'unread'
                  ? 'You are all caught up on verified alerts.'
                  : 'Verified price alerts and official government announcement notifications will appear here once backend event delivery is active. No fake alerts are generated.'
              }
            />
          }
          ListFooterComponent={
            visibleCount < items.length ? (
              <SecondaryButton
                label="Load More Notifications"
                variant="outline"
                onPress={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              />
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
  listContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  quickActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tabsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabChip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  markAllBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgeGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
