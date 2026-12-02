import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorState, LoadingIndicator } from '@/components';
import { useTheme } from '@/theme';
import {
  DashboardLoadStatus,
  HomeDashboardData,
  OfficialAnnouncementSummary,
} from '@/types/dashboard';

import { HomeCategoryShortcut } from '../utils';
import { CategoryShortcuts } from './CategoryShortcuts';
import { DataCoverageCard } from './DataCoverageCard';
import { DistrictSelector } from './DistrictSelector';
import { ImportantUpdatesSection } from './ImportantUpdatesSection';
import { LatestMarketPricesSection } from './LatestMarketPricesSection';
import { NationalOverviewGrid } from './NationalOverviewGrid';
import { OfficialAnnouncementsSection } from './OfficialAnnouncementsSection';
import { PriceMovementSection } from './PriceMovementSection';
import { WelcomeHeader } from './WelcomeHeader';

export interface HomeDashboardViewProps {
  isAuthenticated: boolean;
  firstName: string | null;
  selectedDistrictCode: string | null;
  selectedDistrictName: string | null;
  onSelectDistrict: (districtCode: string | null) => void;
  status: DashboardLoadStatus;
  data: HomeDashboardData | null;
  errorMessage: string | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  onRetry: () => void;
  onPressNotifications: () => void;
  onSelectCategory: (category: HomeCategoryShortcut) => void;
  onViewAllPrices: () => void;
  onViewAllAnnouncements: () => void;
  onSelectAnnouncement: (item: OfficialAnnouncementSummary) => void;
  onViewAllAlerts: () => void;
  now?: Date;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  isAuthenticated,
  firstName,
  selectedDistrictCode,
  selectedDistrictName,
  onSelectDistrict,
  status,
  data,
  errorMessage,
  isRefreshing,
  onRefresh,
  onRetry,
  onPressNotifications,
  onSelectCategory,
  onViewAllPrices,
  onViewAllAnnouncements,
  onSelectAnnouncement,
  onViewAllAlerts,
  now,
}) => {
  const theme = useTheme();

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <WelcomeHeader
        isAuthenticated={isAuthenticated}
        firstName={firstName}
        selectedDistrictName={selectedDistrictName}
        unreadNotificationsCount={data?.unreadNotificationsCount ?? null}
        onPressNotifications={onPressNotifications}
        now={now}
      />

      {status === 'loading' && !data ? (
        <LoadingIndicator fullScreen message="Loading Salone PriceWatch dashboard..." />
      ) : status === 'error' || status === 'offline' ? (
        <View
          style={[
            styles.centeredBlock,
            { paddingHorizontal: theme.layout.screenPaddingHorizontal },
          ]}
        >
          <ErrorState
            title={status === 'offline' ? 'You Are Offline' : 'Unable to Load Dashboard'}
            description={
              errorMessage ??
              'Could not load the citizen dashboard right now. Please check your connection and try again.'
            }
            onRetry={onRetry}
          />
        </View>
      ) : data ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingVertical: theme.spacing.md,
              paddingBottom: theme.spacing['2xl'],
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
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.centeredContent,
              { maxWidth: theme.layout.maxContentWidth, gap: theme.spacing.lg },
            ]}
          >
            <DistrictSelector
              selectedDistrictCode={selectedDistrictCode}
              selectedDistrictName={selectedDistrictName}
              onSelectDistrict={onSelectDistrict}
            />

            <NationalOverviewGrid
              overview={data.overview}
              districtName={selectedDistrictName}
              isBackendConnected={data.coverage.isBackendConnected}
            />

            <CategoryShortcuts onSelectCategory={onSelectCategory} />

            <LatestMarketPricesSection
              items={data.latestMarketPrices}
              onViewAll={onViewAllPrices}
            />

            <PriceMovementSection items={data.priceMovements} />

            <OfficialAnnouncementsSection
              items={data.officialAnnouncements}
              onViewAll={onViewAllAnnouncements}
              onSelectAnnouncement={onSelectAnnouncement}
            />

            <ImportantUpdatesSection
              items={data.importantUpdates}
              onViewAll={onViewAllAlerts}
            />

            <DataCoverageCard coverage={data.coverage} />
          </View>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  centeredContent: {
    width: '100%',
    alignSelf: 'center',
  },
  centeredBlock: {
    flex: 1,
    justifyContent: 'center',
  },
});
