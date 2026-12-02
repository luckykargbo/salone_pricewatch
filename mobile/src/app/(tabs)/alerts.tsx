import { Href, useRouter } from 'expo-router';
import React, { useCallback } from 'react';

import { AnnouncementsCentreView } from '@/features/announcements/components/AnnouncementsCentreView';
import { useAnnouncements } from '@/features/announcements/useAnnouncements';

export default function AlertsScreen() {
  const router = useRouter();
  const state = useAnnouncements();

  const handleSelectAnnouncement = useCallback(
    (announcementId: string) => {
      router.push(`/announcements/${encodeURIComponent(announcementId)}` as Href);
    },
    [router],
  );

  const handleChooseMyAlerts = useCallback(() => {
    router.push('/account/notifications');
  }, [router]);

  return (
    <AnnouncementsCentreView
      status={state.status}
      errorMessage={state.errorMessage}
      categories={state.categories}
      featuredAnnouncement={state.featuredAnnouncement}
      announcements={state.filteredAnnouncements}
      meta={state.meta}
      filters={state.filters}
      activeFilterCount={state.activeFilterCount}
      isRefreshing={state.isRefreshing}
      onChangeQuery={state.setQuery}
      onChangeStatusFilter={state.setStatusFilter}
      onSelectCategory={state.setCategoryId}
      onChangeAuthorityName={state.setAuthorityName}
      onChangeCommodityQuery={state.setCommodityQuery}
      onChangePublishedAfter={state.setPublishedAfter}
      onChangeEffectiveAfter={state.setEffectiveAfter}
      onClearAllFilters={state.clearAllFilters}
      onSelectAnnouncement={handleSelectAnnouncement}
      onChooseMyAlerts={handleChooseMyAlerts}
      onRefresh={() => void state.refresh()}
      onRetry={state.retry}
    />
  );
}
