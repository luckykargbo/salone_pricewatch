import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';

import { CommodityDetailView } from '@/features/commodities/components/CommodityDetailView';
import { useCommodityDetail } from '@/features/commodities/useCommodityDetail';
import {
  getUserSubscriptions,
  removeUserSubscription,
  upsertUserSubscription,
} from '@/services/notifications/notificationService';
import { useAuth } from '@/stores/authStore';

export default function CommodityDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ commodityId?: string }>();
  const commodityId =
    typeof params.commodityId === 'string' ? params.commodityId.trim() : '';

  const detail = useCommodityDetail(commodityId);
  const { status: authStatus, user } = useAuth();
  const isAuthenticated = authStatus === 'authenticated' && user !== null;
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriptionNote, setSubscriptionNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user || !commodityId) {
      return;
    }
    let active = true;
    getUserSubscriptions(user.id).then((subs) => {
      if (active) {
        setIsSubscribed(subs.some((s) => s.commodityId === commodityId && s.isActive));
      }
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, user, commodityId]);

  const handleToggleSubscription = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setSubscriptionNote('Sign in to save commodity price alert subscriptions.');
      router.push('/auth/sign-in');
      return;
    }
    if (isSubscribed) {
      await removeUserSubscription(user.id, commodityId);
      setIsSubscribed(false);
      setSubscriptionNote('Unsubscribed from price alerts for this commodity.');
    } else {
      const now = new Date().toISOString();
      await upsertUserSubscription({
        id: `sub-${commodityId}-${Date.now()}`,
        userId: user.id,
        commodityId,
        districtId: null,
        marketId: null,
        thresholdPercent: 5,
        frequency: 'IMMEDIATELY',
        isActive: true,
        createdAt: now,
        updatedAt: now,
        lastNotifiedAt: null,
      });
      setIsSubscribed(true);
      setSubscriptionNote('Following this commodity for verified price alerts.');
    }
  }, [isAuthenticated, user, isSubscribed, commodityId, router]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/prices');
    }
  }, [router]);

  const handleSelectRelated = useCallback(
    (relatedId: string) => {
      router.push({
        pathname: '/prices/[commodityId]',
        params: { commodityId: relatedId },
      });
    },
    [router],
  );

  const handleViewFullPriceHistory = useCallback(() => {
    router.push(`/prices/intelligence?commodityId=${encodeURIComponent(commodityId)}` as Href);
  }, [router, commodityId]);

  const handleViewPriceForecasts = useCallback(() => {
    router.push(`/prices/forecasts?commodityId=${encodeURIComponent(commodityId)}` as Href);
  }, [router, commodityId]);

  return (
    <CommodityDetailView
      status={detail.status}
      record={detail.record}
      errorMessage={detail.errorMessage}
      onBack={handleBack}
      onRetry={() => void detail.retry()}
      onSelectRelated={handleSelectRelated}
      onViewFullPriceHistory={handleViewFullPriceHistory}
      onViewPriceForecasts={handleViewPriceForecasts}
      isSubscribed={isAuthenticated ? isSubscribed : false}
      onToggleSubscription={() => void handleToggleSubscription()}
      subscriptionNote={subscriptionNote}
    />
  );
}
