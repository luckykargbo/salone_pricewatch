import { Href, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import { NotificationCentreView } from '@/features/notifications/components/NotificationCentreView';
import { useNotificationCentre } from '@/features/notifications/useNotificationCentre';
import { resolveNotificationRoute } from '@/services/notifications/notificationRules';
import { useAuth } from '@/stores/authStore';
import { NotificationItem } from '@/types/notifications';

export default function NotificationsScreen() {
  const router = useRouter();
  const { status: authStatus, user } = useAuth();
  const isAuthenticated = authStatus === 'authenticated' && user !== null;
  const centre = useNotificationCentre(isAuthenticated ? user.id : null);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/home');
  }, [router]);

  const handlePressNotification = useCallback(
    (item: NotificationItem) => {
      if (!item.isRead) void centre.markAsRead(item.id);
      const target = resolveNotificationRoute(item);
      router.push(target as Href);
    },
    [centre, router],
  );

  return (
    <NotificationCentreView
      status={centre.status}
      errorMessage={centre.errorMessage}
      items={centre.filteredItems}
      unreadCount={centre.unreadCount}
      activeTab={centre.activeTab}
      meta={centre.meta}
      isAuthenticated={isAuthenticated}
      isRefreshing={centre.isRefreshing}
      onBack={handleBack}
      onChangeTab={centre.setActiveTab}
      onPressNotification={handlePressNotification}
      onMarkAsRead={(id) => void centre.markAsRead(id)}
      onMarkAllAsRead={() => void centre.markAllAsRead()}
      onDismiss={(id) => void centre.dismiss(id)}
      onOpenPreferences={() => router.push('/notifications/preferences' as Href)}
      onOpenSubscriptions={() => router.push('/notifications/subscriptions' as Href)}
      onSignIn={() => router.push('/auth/sign-in')}
      onRefresh={() => void centre.refresh()}
      onRetry={centre.retry}
    />
  );
}
