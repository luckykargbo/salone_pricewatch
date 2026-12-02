import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppCard,
  AppHeader,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingIndicator,
  PrimaryButton,
  SearchInput,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { formatShortDate } from '@/features/home/utils';
import { getAnnouncementStatusMeta } from '@/services/announcements/announcementUtils';
import { useTheme } from '@/theme';
import {
  AnnouncementCategory,
  AnnouncementFilterState,
  AnnouncementsFetchMeta,
  GovernmentAnnouncement,
  GovernmentAnnouncementStatus,
} from '@/types/announcements';

import { AnnouncementCard } from './AnnouncementCard';

export interface AnnouncementsCentreViewProps {
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  categories: readonly AnnouncementCategory[];
  featuredAnnouncement: GovernmentAnnouncement | null;
  announcements: readonly GovernmentAnnouncement[];
  meta: AnnouncementsFetchMeta | null;
  filters: AnnouncementFilterState;
  activeFilterCount: number;
  isRefreshing: boolean;
  onChangeQuery: (query: string) => void;
  onChangeStatusFilter: (status: GovernmentAnnouncementStatus | null) => void;
  onSelectCategory: (categoryId: string | null) => void;
  onChangeAuthorityName: (name: string) => void;
  onChangeCommodityQuery: (commodity: string) => void;
  onChangePublishedAfter: (date: string) => void;
  onChangeEffectiveAfter: (date: string) => void;
  onClearAllFilters: () => void;
  onSelectAnnouncement: (announcementId: string) => void;
  onChooseMyAlerts: () => void;
  onRefresh: () => void;
  onRetry: () => void;
}

const STATUS_FILTERS: readonly GovernmentAnnouncementStatus[] = [
  'EFFECTIVE',
  'APPROVED',
  'PROPOSED',
  'WITHDRAWN',
  'EXPIRED',
];

const PAGE_SIZE = 10;

export const AnnouncementsCentreView: React.FC<AnnouncementsCentreViewProps> = ({
  status,
  errorMessage,
  categories,
  featuredAnnouncement,
  announcements,
  meta,
  filters,
  activeFilterCount,
  isRefreshing,
  onChangeQuery,
  onChangeStatusFilter,
  onSelectCategory,
  onChangeAuthorityName,
  onChangeCommodityQuery,
  onChangePublishedAfter,
  onChangeEffectiveAfter,
  onClearAllFilters,
  onSelectAnnouncement,
  onChooseMyAlerts,
  onRefresh,
  onRetry,
}) => {
  const theme = useTheme();
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const hasSearchOrFilters = filters.query.trim().length > 0 || activeFilterCount > 0;
  const pagedAnnouncements = useMemo(
    () => announcements.slice(0, visibleCount),
    [announcements, visibleCount],
  );

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <AppHeader
        title="Government Announcements"
        subtitle="Stay informed about official government decisions and essential commodity price updates."
        showBrandAccent
      />

      {status === 'loading' ? (
        <LoadingIndicator fullScreen message="Loading official announcements..." />
      ) : status === 'error' ? (
        <View
          style={[
            styles.centeredBlock,
            { paddingHorizontal: theme.layout.screenPaddingHorizontal },
          ]}
        >
          <ErrorState
            title="Unable to Load Announcements"
            description={errorMessage ?? 'Could not load official announcements right now.'}
            onRetry={onRetry}
          />
        </View>
      ) : (
        <FlatList
          data={pagedAnnouncements}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingVertical: theme.spacing.md,
              paddingBottom: theme.spacing['2xl'],
              gap: theme.spacing.md,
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
            <View style={{ gap: theme.spacing.md }}>
              {meta?.isCached ? (
                <View
                  testID="announcements-cache-banner"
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
                    Showing cached announcements (offline). Last synced:{' '}
                    {formatShortDate(meta.lastUpdatedAt)}.
                  </Text>
                </View>
              ) : null}

              {/* Featured Official Announcement (verified only) */}
              {featuredAnnouncement && !hasSearchOrFilters ? (
                <View style={{ gap: theme.spacing.xs }}>
                  <SectionHeader
                    title="Featured Announcement"
                    subtitle="Most recent verified official government notice"
                  />
                  <AnnouncementCard
                    announcement={featuredAnnouncement}
                    category={categoryMap.get(featuredAnnouncement.categoryId) ?? null}
                    featured
                    onPress={() => onSelectAnnouncement(featuredAnnouncement.id)}
                  />
                  <SecondaryButton
                    label="Read Full Announcement"
                    variant="outline"
                    onPress={() => onSelectAnnouncement(featuredAnnouncement.id)}
                    testID="featured-read-full"
                  />
                </View>
              ) : null}

              {/* Search */}
              <SearchInput
                value={filters.query}
                onChangeText={onChangeQuery}
                placeholder="Search title, authority, commodity, reference..."
                accessibilityLabel="Search official announcements"
                testID="announcements-search-input"
              />

              {/* Status quick filter chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: theme.spacing.xs }}
              >
                <Pressable
                  onPress={() => onChangeStatusFilter(null)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filters.status === null }}
                  testID="status-chip-all"
                  style={[
                    styles.chip,
                    {
                      borderRadius: theme.radius.full,
                      backgroundColor:
                        filters.status === null ? theme.colors.primary : theme.colors.surface,
                      borderColor:
                        filters.status === null ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color:
                          filters.status === null
                            ? theme.colors.textOnPrimary
                            : theme.colors.textPrimary,
                        fontWeight: theme.fontWeights.semibold,
                      },
                    ]}
                  >
                    All Statuses
                  </Text>
                </Pressable>
                {STATUS_FILTERS.map((st) => {
                  const metaInfo = getAnnouncementStatusMeta(st);
                  const active = filters.status === st;
                  return (
                    <Pressable
                      key={st}
                      onPress={() => onChangeStatusFilter(active ? null : st)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      testID={`status-chip-${st}`}
                      style={[
                        styles.chip,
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
                        {metaInfo.shortLabel}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Category horizontal chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: theme.spacing.xs }}
              >
                <Pressable
                  onPress={() => onSelectCategory(null)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filters.categoryId === null }}
                  testID="announcement-category-all"
                  style={[
                    styles.chip,
                    {
                      borderRadius: theme.radius.full,
                      backgroundColor:
                        filters.categoryId === null ? theme.colors.secondary : theme.colors.surface,
                      borderColor:
                        filters.categoryId === null ? theme.colors.secondary : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color:
                          filters.categoryId === null
                            ? theme.colors.textOnSecondary
                            : theme.colors.textPrimary,
                      },
                    ]}
                  >
                    All Categories
                  </Text>
                </Pressable>
                {categories.map((cat) => {
                  const active = filters.categoryId === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => onSelectCategory(active ? null : cat.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      testID={`announcement-category-${cat.id}`}
                      style={[
                        styles.chip,
                        {
                          borderRadius: theme.radius.full,
                          backgroundColor: active ? theme.colors.secondary : theme.colors.surface,
                          borderColor: active ? theme.colors.secondary : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          theme.typography.caption,
                          {
                            color: active
                              ? theme.colors.textOnSecondary
                              : theme.colors.textPrimary,
                          },
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Filter toolbar + Alerts preferences entry point */}
              <View style={styles.toolbarRow}>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {announcements.length}{' '}
                  {announcements.length === 1 ? 'announcement' : 'announcements'}
                </Text>

                <View style={styles.toolbarActions}>
                  {hasSearchOrFilters ? (
                    <Pressable
                      onPress={onClearAllFilters}
                      accessibilityRole="button"
                      accessibilityLabel="Clear all filters"
                      testID="announcements-clear-filters"
                      hitSlop={8}
                      style={styles.clearBtn}
                    >
                      <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
                        Clear all
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={() => setFilterModalVisible(true)}
                    accessibilityRole="button"
                    accessibilityLabel="More announcement filters"
                    testID="announcements-more-filters"
                    style={[
                      styles.filterBtn,
                      {
                        borderRadius: theme.radius.md,
                        borderColor:
                          activeFilterCount > 0 ? theme.colors.primary : theme.colors.border,
                        backgroundColor:
                          activeFilterCount > 0 ? theme.colors.primarySoft : theme.colors.surface,
                      },
                    ]}
                  >
                    <Ionicons name="options-outline" size={16} color={theme.colors.primary} />
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.primary, marginLeft: 6, fontWeight: '600' },
                      ]}
                    >
                      Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                    </Text>
                  </Pressable>
                </View>
              </View>

              <SectionHeader
                title="Latest Announcements"
                subtitle="Chronological public notices — separate from market observations"
              />
            </View>
          }
          renderItem={({ item }) => (
            <AnnouncementCard
              announcement={item}
              category={categoryMap.get(item.categoryId) ?? null}
              onPress={() => onSelectAnnouncement(item.id)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              iconName="megaphone-outline"
              title={
                hasSearchOrFilters
                  ? 'No Matching Announcements Found'
                  : 'No official announcements are currently available.'
              }
              description={
                hasSearchOrFilters
                  ? 'Try clearing or adjusting your search query, status, category, or date filters.'
                  : 'Verified government price notices will appear here when published by authorized Sierra Leonean institutions. No fictional notices are shown.'
              }
              actionLabel={hasSearchOrFilters ? 'Clear All Filters' : undefined}
              onAction={hasSearchOrFilters ? onClearAllFilters : undefined}
            />
          }
          ListFooterComponent={
            <View style={{ gap: theme.spacing.md, marginTop: theme.spacing.sm }}>
              {visibleCount < announcements.length ? (
                <SecondaryButton
                  label="Load More Announcements"
                  variant="outline"
                  onPress={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                />
              ) : null}

              <AppCard variant="outlined" style={{ gap: theme.spacing.xs }}>
                <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                  Personal Alert Preferences
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  Public government announcements are always accessible without an account. Sign in
                  to manage your personal notification preferences.
                </Text>
                <SecondaryButton
                  label="Choose My Alerts"
                  variant="subtle"
                  onPress={onChooseMyAlerts}
                />
              </AppCard>
            </View>
          }
        />
      )}

      {/* Advanced Filters Modal */}
      <Modal
        visible={filterModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <SafeAreaView
          style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
          edges={['top', 'bottom', 'left', 'right']}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.divider,
                paddingHorizontal: theme.layout.screenPaddingHorizontal,
                paddingVertical: theme.spacing.sm,
              },
            ]}
          >
            <Text style={[theme.typography.h3, { color: theme.colors.primary, flex: 1 }]}>
              Announcement Filters
            </Text>
            <IconButton
              icon={<Ionicons name="close" size={22} color={theme.colors.primary} />}
              onPress={() => setFilterModalVisible(false)}
              accessibilityLabel="Close filters"
            />
          </View>

          <ScrollView
            contentContainerStyle={{
              padding: theme.layout.screenPaddingHorizontal,
              gap: theme.spacing.md,
            }}
          >
            <View>
              <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                Issuing Authority
              </Text>
              <TextInput
                value={filters.authorityName}
                onChangeText={onChangeAuthorityName}
                placeholder="e.g. Petroleum Regulatory Agency, Ministry of Trade"
                placeholderTextColor={theme.colors.textMuted}
                accessibilityLabel="Filter by issuing authority"
                style={[
                  styles.input,
                  {
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                    color: theme.colors.textPrimary,
                    backgroundColor: theme.colors.surface,
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                Commodity
              </Text>
              <TextInput
                value={filters.commodityQuery}
                onChangeText={onChangeCommodityQuery}
                placeholder="e.g. Petrol, Rice, Cement"
                placeholderTextColor={theme.colors.textMuted}
                accessibilityLabel="Filter by commodity"
                style={[
                  styles.input,
                  {
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                    color: theme.colors.textPrimary,
                    backgroundColor: theme.colors.surface,
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                Published On or After (YYYY-MM-DD)
              </Text>
              <TextInput
                value={filters.publishedAfter}
                onChangeText={onChangePublishedAfter}
                placeholder="2026-01-01"
                placeholderTextColor={theme.colors.textMuted}
                accessibilityLabel="Published on or after date"
                style={[
                  styles.input,
                  {
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                    color: theme.colors.textPrimary,
                    backgroundColor: theme.colors.surface,
                  },
                ]}
              />
            </View>

            <View>
              <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                Effective On or After (YYYY-MM-DD)
              </Text>
              <TextInput
                value={filters.effectiveAfter}
                onChangeText={onChangeEffectiveAfter}
                placeholder="2026-01-01"
                placeholderTextColor={theme.colors.textMuted}
                accessibilityLabel="Effective on or after date"
                style={[
                  styles.input,
                  {
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                    color: theme.colors.textPrimary,
                    backgroundColor: theme.colors.surface,
                  },
                ]}
              />
            </View>

            <View style={{ gap: theme.spacing.xs, paddingTop: theme.spacing.sm }}>
              <PrimaryButton label="Apply Filters" onPress={() => setFilterModalVisible(false)} />
              <SecondaryButton
                label="Clear All Filters"
                variant="outline"
                onPress={() => {
                  onClearAllFilters();
                  setFilterModalVisible(false);
                }}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  centeredBlock: {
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
  chip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 6,
    fontSize: 15,
  },
});
