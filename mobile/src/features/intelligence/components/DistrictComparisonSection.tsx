import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppCard, Divider, EmptyState, SectionHeader } from '@/components';
import { DISTRICTS } from '@/data/districts';
import { formatLeonePrice, formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { DistrictComparisonEntry } from '@/types/intelligence';

export interface DistrictComparisonSectionProps {
  entries: readonly DistrictComparisonEntry[];
  selectedDistrictId: string | null;
  onSelectDistrict: (districtId: string | null) => void;
}

export const DistrictComparisonSection: React.FC<DistrictComparisonSectionProps> = ({
  entries,
  selectedDistrictId,
  onSelectDistrict,
}) => {
  const theme = useTheme();
  const missingCount = Math.max(0, DISTRICTS.length - entries.length);

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="District Comparison"
        subtitle={`${entries.length} of ${DISTRICTS.length} Sierra Leone districts have verified observations`}
      />

      {entries.length === 0 ? (
        <EmptyState
          iconName="map-outline"
          title="No District-Level Averages Available"
          description="District averages appear only when verified market observations exist. Missing districts are never filled with estimated prices."
        />
      ) : (
        <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
          {entries.map((entry, idx) => {
            const active = selectedDistrictId === entry.districtId;
            return (
              <View key={entry.districtId}>
                <Pressable
                  onPress={() => onSelectDistrict(active ? null : entry.districtId)}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter by ${entry.districtName}. Average ${formatLeonePrice(entry.averagePrice)} per ${entry.unit}`}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      paddingVertical: theme.spacing.sm,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                        {entry.districtName}
                      </Text>
                      {active ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={theme.colors.primary}
                          style={{ marginLeft: 6 }}
                        />
                      ) : null}
                    </View>
                    <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                      {entry.observationCount} observation(s) • Latest:{' '}
                      {formatShortDate(entry.latestObservationDate)}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted, marginTop: 2 },
                      ]}
                    >
                      {entry.coverageNote}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[theme.typography.subtitle, { color: theme.colors.textPrimary }]}>
                      {formatLeonePrice(entry.averagePrice)}
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      avg / {entry.unit}
                    </Text>
                  </View>
                </Pressable>
                {idx < entries.length - 1 ? <Divider spacingVertical={0} /> : null}
              </View>
            );
          })}

          {missingCount > 0 ? (
            <>
              <Divider spacingVertical={theme.spacing.xs} />
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                {missingCount} other district(s) currently have insufficient data for this period.
              </Text>
            </>
          ) : null}
        </AppCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
