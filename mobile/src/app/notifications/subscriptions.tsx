import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';

import { AccountGate } from '@/components';
import { SubscriptionsView } from '@/features/notifications/components/SubscriptionsView';
import {
  getUserSubscriptions,
  removeUserSubscription,
  upsertUserSubscription,
} from '@/services/notifications/notificationService';
import { useAccount } from '@/stores/accountStore';
import { useAuth } from '@/stores/authStore';
import { CommoditySubscription } from '@/types/notifications';

function SubscriptionsContent({ userId }: { userId: string }) {
  const router = useRouter();
  const { profile } = useAccount();
  const [subscriptions, setSubscriptions] = useState<CommoditySubscription[]>([]);

  useEffect(() => {
    let active = true;
    getUserSubscriptions(userId).then((loaded) => {
      if (active) setSubscriptions(loaded);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleToggleCommodity = useCallback(
    async (commodityId: string) => {
      const exists = subscriptions.some((s) => s.commodityId === commodityId);
      if (exists) {
        const next = await removeUserSubscription(userId, commodityId);
        setSubscriptions(next);
      } else {
        const now = new Date().toISOString();
        const next = await upsertUserSubscription({
          id: `sub-${commodityId}-${Date.now()}`,
          userId,
          commodityId,
          districtId: profile?.districtCode ?? null,
          marketId: null,
          thresholdPercent: 5,
          frequency: 'IMMEDIATELY',
          isActive: true,
          createdAt: now,
          updatedAt: now,
          lastNotifiedAt: null,
        });
        setSubscriptions(next);
      }
    },
    [subscriptions, userId, profile?.districtCode],
  );

  return (
    <SubscriptionsView
      subscriptions={subscriptions}
      onToggleCommodity={(id) => void handleToggleCommodity(id)}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
    />
  );
}

export default function SubscriptionsScreen() {
  const { user } = useAuth();
  return (
    <AccountGate
      title="Commodity Subscriptions"
      purpose="follow essential commodities and manage your personalized price alerts"
      iconName="notifications-outline"
      returnTo="/account/commodities"
    >
      {() => (user ? <SubscriptionsContent userId={user.id} /> : null)}
    </AccountGate>
  );
}
