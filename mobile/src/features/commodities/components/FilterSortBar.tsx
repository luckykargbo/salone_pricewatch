import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppCard, Badge, Divider, IconButton, PrimaryButton, SecondaryButton } from '@/components';
import { DISTRICTS, getDistrict } from '@/data/districts';
import { useTheme } from '@/theme';
import { CatalogueFilterState, CatalogueSortOption } from '@/types/commodities';

export interface FilterSortBarProps {
  filters: CatalogueFilterState;
  activeFilterCount: number;
  resultCount: number;
  priceSortSkippedDueToUnits: boolean;
  onChangeOnlyVerified: (value: boolean) => void;
  onChangeOnlyWithPriceData: (value: boolean) => void;
  onChangeDistrictCode: (districtCode: string | null) => void;
  onChangeSortBy: (sortBy: CatalogueSortOption) => void;
  onClearAllFilters: () => void;
}

const SORT_OPTIONS: readonly { value: CatalogueSortOption; label: string; note?: string }[] = [
  { value: 'alpha-asc', label: 'Alphabetical (A–Z)' },
  { value: 'alpha-desc', label: 'Alphabetical (Z–A)' },
  { value: 'recent', label: 'Most Recently Updated' },
  {
    value: 'price-high',
    label: 'Highest Available Price',
    note: 'Applies only when verified items share compatible units',
  },
  {
    value: 'price-low',
    label: 'Lowest Available Price',
    note: 'Applies only when verified items share compatible units',
  },
];

export const FilterSortBar: React.FC<FilterSortBarProps> = ({
  filters,
  activeFilterCount,
  resultCount,
  priceSortSkippedDueToUnits,
  onChangeOnlyVerified,
  onChangeOnlyWithPriceData,
  onChangeDistrictCode,
  onChangeSortBy,
  onClearAllFilters,
}) => {
  const theme = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const selectedDistrictName = getDistrict(filters.districtCode)?.name ?? null;
  const activeSortLabel =
    SORT_OPTIONS.find((option) => option.value === filters.sortBy)?.label ?? 'Alphabetical (A–Z)';

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <View style={styles.barRow}>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          {resultCount} {resultCount === 1 ? 'commodity' : 'commodities'}
        </Text>

        <View style={styles.actionsRow}>
          {activeFilterCount > 0 || filters.query.trim().length > 0 ? (
            <Pressable
              onPress={onClearAllFilters}
              accessibilityRole="button"
              accessibilityLabel="Clear all filters"
              testID="catalogue-clear-filters"
              hitSlop={8}
              style={styles.clearButton}
            >
              <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
                Clear all
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => setModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={`Filter and sort commodities. ${activeFilterCount} active filters`}
            testID="catalogue-filter-sort-trigger"
            style={[
              styles.triggerButton,
              {
                minHeight: 36,
                borderRadius: theme.radius.md,
                paddingHorizontal: theme.spacing.sm,
                backgroundColor:
                  activeFilterCount > 0 ? theme.colors.primarySoft : theme.colors.surface,
                borderColor: activeFilterCount > 0 ? theme.colors.primary : theme.colors.border,
              },
            ]}
          >
            <Ionicons name="options-outline" size={16} color={theme.colors.primary} />
            <Text
              style={[
                theme.typography.caption,
                {
                  color: theme.colors.primary,
                  fontWeight: theme.fontWeights.semibold,
                  marginLeft: 6,
                },
              ]}
            >
              Filter & Sort{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Text>
          </Pressable>
        </View>
      </View>

      {priceSortSkippedDueToUnits ? (
        <View
          style={[
            styles.unitNotice,
            {
              backgroundColor: theme.colors.warningSoft,
              borderRadius: theme.radius.md,
              padding: theme.spacing.sm,
            },
          ]}
        >
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={theme.colors.warning}
            style={{ marginRight: 6 }}
          />
          <Text style={[theme.typography.caption, { color: theme.colors.warning, flex: 1 }]}>
            Price sorting requires matching measurement units. Showing alphabetical order to avoid
            comparing incompatible units.
          </Text>
        </View>
      ) : null}

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView
          style={[styles.modalSafeArea, { backgroundColor: theme.colors.background }]}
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
            <View style={{ flex: 1 }}>
              <Text
                style={[theme.typography.h3, { color: theme.colors.primary }]}
                accessibilityRole="header"
              >
                Filter & Sort
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Sort: {activeSortLabel}
                {selectedDistrictName ? ` • District: ${selectedDistrictName}` : ''}
              </Text>
            </View>
            <IconButton
              icon={<Ionicons name="close" size={22} color={theme.colors.primary} />}
              onPress={() => setModalVisible(false)}
              accessibilityLabel="Close filter and sort"
            />
          </View>

          <ScrollView
            contentContainerStyle={{
              padding: theme.layout.screenPaddingHorizontal,
              gap: theme.spacing.lg,
            }}
          >
            {/* Availability filters */}
            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                Data Availability Filters
              </Text>
              <AppCard variant="outlined" style={{ padding: 0, overflow: 'hidden' }}>
                <Pressable
                  onPress={() => onChangeOnlyVerified(!filters.onlyVerified)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: filters.onlyVerified }}
                  testID="filter-only-verified"
                  style={[
                    styles.toggleRow,
                    {
                      minHeight: theme.layout.minTouchTarget + 6,
                      paddingHorizontal: theme.spacing.md,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                      Verified observations only
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                      Show commodities with a verified market price
                    </Text>
                  </View>
                  <Ionicons
                    name={filters.onlyVerified ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={filters.onlyVerified ? theme.colors.primary : theme.colors.textMuted}
                  />
                </Pressable>

                <Divider spacingVertical={0} />

                <Pressable
                  onPress={() => onChangeOnlyWithPriceData(!filters.onlyWithPriceData)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: filters.onlyWithPriceData }}
                  testID="filter-only-with-price"
                  style={[
                    styles.toggleRow,
                    {
                      minHeight: theme.layout.minTouchTarget + 6,
                      paddingHorizontal: theme.spacing.md,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                      Price data available
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                      Hide commodities awaiting initial price observations
                    </Text>
                  </View>
                  <Ionicons
                    name={filters.onlyWithPriceData ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={filters.onlyWithPriceData ? theme.colors.primary : theme.colors.textMuted}
                  />
                </Pressable>
              </AppCard>
            </View>

            {/* Sort By */}
            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.label, { color: theme.colors.primary }]}>Sort By</Text>
              <AppCard variant="outlined" style={{ padding: 0, overflow: 'hidden' }}>
                {SORT_OPTIONS.map((option, idx) => {
                  const selected = filters.sortBy === option.value;
                  return (
                    <View key={option.value}>
                      <Pressable
                        onPress={() => onChangeSortBy(option.value)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        testID={`sort-option-${option.value}`}
                        style={[
                          styles.toggleRow,
                          {
                            minHeight: theme.layout.minTouchTarget + 4,
                            paddingHorizontal: theme.spacing.md,
                            backgroundColor: selected
                              ? theme.colors.primarySoft
                              : theme.colors.surface,
                          },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              theme.typography.bodyMedium,
                              { color: selected ? theme.colors.primary : theme.colors.textPrimary },
                            ]}
                          >
                            {option.label}
                          </Text>
                          {option.note ? (
                            <Text
                              style={[
                                theme.typography.caption,
                                { color: theme.colors.textSecondary },
                              ]}
                            >
                              {option.note}
                            </Text>
                          ) : null}
                        </View>
                        {selected ? (
                          <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                        ) : null}
                      </Pressable>
                      {idx < SORT_OPTIONS.length - 1 ? <Divider spacingVertical={0} /> : null}
                    </View>
                  );
                })}
              </AppCard>
            </View>

            {/* District Coverage Filter */}
            <View style={{ gap: theme.spacing.xs }}>
              <View style={styles.districtHeaderRow}>
                <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                  District Coverage
                </Text>
                {filters.districtCode ? (
                  <Badge label={selectedDistrictName ?? filters.districtCode} variant="secondary" />
                ) : null}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: theme.spacing.xs }}
              >
                <Pressable
                  onPress={() => onChangeDistrictCode(null)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: filters.districtCode === null }}
                  style={[
                    styles.districtChip,
                    {
                      borderRadius: theme.radius.full,
                      backgroundColor:
                        filters.districtCode === null ? theme.colors.primary : theme.colors.surface,
                      borderColor:
                        filters.districtCode === null ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color:
                          filters.districtCode === null
                            ? theme.colors.textOnPrimary
                            : theme.colors.textPrimary,
                      },
                    ]}
                  >
                    All Districts
                  </Text>
                </Pressable>

                {DISTRICTS.map((district) => {
                  const selected = filters.districtCode === district.code;
                  return (
                    <Pressable
                      key={district.code}
                      onPress={() => onChangeDistrictCode(selected ? null : district.code)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      testID={`filter-district-${district.code}`}
                      style={[
                        styles.districtChip,
                        {
                          borderRadius: theme.radius.full,
                          backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
                          borderColor: selected ? theme.colors.primary : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          theme.typography.caption,
                          {
                            color: selected ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                          },
                        ]}
                      >
                        {district.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={{ gap: theme.spacing.xs, paddingTop: theme.spacing.sm }}>
              <PrimaryButton label="Apply Filters" onPress={() => setModalVisible(false)} />
              <SecondaryButton
                label="Clear All Filters"
                variant="outline"
                onPress={() => {
                  onClearAllFilters();
                  setModalVisible(false);
                }}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  triggerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  unitNotice: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalSafeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  districtHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  districtChip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
});
