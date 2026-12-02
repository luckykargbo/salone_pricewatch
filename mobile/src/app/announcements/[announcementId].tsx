import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { Share } from 'react-native';

import { AnnouncementDetailView } from '@/features/announcements/components/AnnouncementDetailView';
import { useAnnouncementDetail } from '@/features/announcements/useAnnouncementDetail';
import { buildAnnouncementShareText } from '@/services/announcements/announcementUtils';

export default function AnnouncementDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ announcementId?: string }>();
  const announcementId =
    typeof params.announcementId === 'string' ? params.announcementId.trim() : '';

  const detail = useAnnouncementDetail(announcementId);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/alerts');
    }
  }, [router]);

  const handleShare = useCallback(() => {
    if (!detail.announcement) return;
    void Share.share({
      title: detail.announcement.title,
      message: buildAnnouncementShareText(detail.announcement),
    });
  }, [detail.announcement]);

  const handleOpenSourceUrl = useCallback((url: string) => {
    if (!/^https?:\/\//i.test(url)) return;
    void Linking.openURL(url).catch(() => undefined);
  }, []);

  return (
    <AnnouncementDetailView
      status={detail.status}
      announcement={detail.announcement}
      errorMessage={detail.errorMessage}
      onBack={handleBack}
      onRetry={detail.retry}
      onShare={handleShare}
      onOpenSourceUrl={handleOpenSourceUrl}
    />
  );
}
