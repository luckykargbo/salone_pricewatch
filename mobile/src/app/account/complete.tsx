import { useRouter } from 'expo-router';
import React from 'react';

import { AccountGate, AuthScreen, PrimaryButton, StatusCard } from '@/components';
import { getDistrict } from '@/data/districts';
import { resetToHome } from '@/features/auth/navigation';

export default function AccountCompleteScreen() {
  const router = useRouter();

  return (
    <AccountGate
      title="Account Created"
      purpose="view your account"
      iconName="person-outline"
      returnTo="/account/profile"
    >
      {(profile) => {
        const district = getDistrict(profile.districtCode)?.name ?? 'not selected';
        const count = profile.commodityIds.length;
        return (
          <AuthScreen title="Account Created">
            <StatusCard
              tone="success"
              iconName="checkmark-circle-outline"
              title="Your account is ready"
              description={`District: ${district}. Commodities followed: ${count}. You can change these at any time from your profile.`}
            >
              <PrimaryButton label="Go to Home" onPress={() => resetToHome(router)} />
            </StatusCard>
          </AuthScreen>
        );
      }}
    </AccountGate>
  );
}
