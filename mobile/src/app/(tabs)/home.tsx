import { Href, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import { HomeDashboardView } from '@/features/home/components/HomeDashboardView';
import { useCitizenContext } from '@/features/home/useCitizenContext';
import { useHomeDashboard } from '@/features/home/useHomeDashboard';
import { HomeCategoryShortcut } from '@/features/home/utils';
import { OfficialAnnouncementSummary } from '@/types/dashboard';

export default function HomeScreen() {
  const router = useRouter();
  const citizen = useCitizenContext();
  const dashboard = useHomeDashboard(
    citizen.selectedDistrictCode,
    citizen.isDistrictHydrated,
  );

  const handleSelectDistrict = useCallback(
    (districtCode: string | null) => {
      void citizen.setSelectedDistrictCode(districtCode);
    },
    [citizen],
  );

  const handleSelectCategory = useCallback(
    (category: HomeCategoryShortcut) => {
      router.navigate({
        pathname: '/(tabs)/prices',
        params: { category: category.id, categoryName: category.name },
      });
    },
    [router],
  );

  const handleViewAllPrices = useCallback(() => {
    router.navigate('/(tabs)/prices');
  }, [router]);

  const handleViewAllAlerts = useCallback(() => {
    router.navigate('/(tabs)/alerts');
  }, [router]);

  const handleOpenNotifications = useCallback(() => {
    router.push('/notifications' as Href);
  }, [router]);

  const handleSelectAnnouncement = useCallback(
    (item: OfficialAnnouncementSummary) => {
      router.push(`/announcements/${encodeURIComponent(item.id)}` as Href);
    },
    [router],
  );

  return (
    <HomeDashboardView
      isAuthenticated={citizen.isAuthenticated}
      firstName={citizen.firstName}
      selectedDistrictCode={citizen.selectedDistrictCode}
      selectedDistrictName={citizen.selectedDistrictName}
      onSelectDistrict={handleSelectDistrict}
      status={dashboard.status}
      data={dashboard.data}
      errorMessage={dashboard.errorMessage}
      isRefreshing={dashboard.isRefreshing}
      onRefresh={() => void dashboard.refresh()}
      onRetry={() => void dashboard.retry()}
      onPressNotifications={handleOpenNotifications}
      onSelectCategory={handleSelectCategory}
      onViewAllPrices={handleViewAllPrices}
      onViewAllAnnouncements={handleViewAllAlerts}
      onSelectAnnouncement={handleSelectAnnouncement}
      onViewAllAlerts={handleOpenNotifications}
    />
  );
}
