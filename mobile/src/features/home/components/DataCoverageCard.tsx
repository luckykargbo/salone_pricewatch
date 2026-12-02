import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider } from '@/components';
import { useTheme } from '@/theme';
import { DataCoverageMeta } from '@/types/dashboard';

import { formatShortDate } from '../utils';

export interface DataCoverageCardProps {
  coverage: DataCoverageMeta;
}

export const DataCoverageCard: React.FC<DataCoverageCardProps> = ({ coverage }) => {
  const theme = useTheme();

  const districtCoverageText =
    typeof coverage.districtsWithObservations === 'number'
      ? `${coverage.districtsWithObservations} of ${coverage.totalDistricts} districts with verified observations`
      : `Designed for all ${coverage.totalDistricts} districts (0 verified district feeds connected yet)`;

  const lastUpdatedText = coverage.lastSuccessfulUpdate
    ? formatShortDate(coverage.lastSuccessfulUpdate)
    : 'Not yet synchronized';

  return (
    <AppCard variant="tinted" style={{ gap: theme.spacing.sm }}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={theme.colors.primary}
            style={{ marginRight: theme.spacing.xs }}
          />
          <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
            Data Coverage & Freshness
          </Text>
        </View>
        <Badge
          label={coverage.isBackendConnected ? 'Connected' : 'Pending Data'}
          variant={coverage.isBackendConnected ? 'success' : 'neutral'}
        />
      </View>

      <View style={{ gap: 6 }}>
        <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
          {districtCoverageText}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          Last successful update: {lastUpdatedText} • Status: {coverage.freshnessLabel}
        </Text>
      </View>

      <Divider spacingVertical={theme.spacing.xxs} />

      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
        Salone PriceWatch is architected for national coverage across Sierra Leone, but verified
        observations may not yet exist for every district. Observed market prices, official
        government announcements, and future model forecasts are always kept separate.
      </Text>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
});
