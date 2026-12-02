import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider, SecondaryButton, SectionHeader } from '@/components';
import { formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { DataTransparencySummary, PriceTrendInsight } from '@/types/intelligence';

export interface InsightsAndTransparencyProps {
  insights: readonly PriceTrendInsight[];
  transparency: DataTransparencySummary | null;
  canExportCsv: boolean;
  onShareSummary: () => void;
  onExportCsv: () => void;
}

export const InsightsAndTransparency: React.FC<InsightsAndTransparencyProps> = ({
  insights,
  transparency,
  canExportCsv,
  onShareSummary,
  onExportCsv,
}) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.lg }}>
      {/* Price Trend Insights */}
      <View style={{ gap: theme.spacing.sm }}>
        <SectionHeader
          title="Price Trend Insights"
          subtitle="Plain-language summary derived strictly from calculated observations"
        />
        <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
          {insights.map((item, idx) => (
            <View key={item.id}>
              <View style={styles.insightRow}>
                <Ionicons
                  name="bulb-outline"
                  size={18}
                  color={theme.colors.accent}
                  style={{ marginRight: theme.spacing.xs, marginTop: 2 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
                    {item.text}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textMuted, marginTop: 2 },
                    ]}
                  >
                    {item.basis}
                  </Text>
                </View>
              </View>
              {idx < insights.length - 1 ? <Divider spacingVertical={theme.spacing.xs} /> : null}
            </View>
          ))}
        </AppCard>
      </View>

      {/* Export & Share */}
      <View style={{ gap: theme.spacing.xs }}>
        <SectionHeader
          title="Share & Export"
          subtitle="Share verified market summaries or CSV historical observations (excludes forecasts)"
        />
        <View style={[styles.shareRow, { gap: theme.spacing.xs }]}>
          <View style={{ flex: 1 }}>
            <SecondaryButton
              label="Share Summary"
              variant="outline"
              onPress={onShareSummary}
              leftIcon={<Ionicons name="share-outline" size={16} color={theme.colors.primary} />}
              testID="intelligence-share-summary"
            />
          </View>
          <View style={{ flex: 1 }}>
            <SecondaryButton
              label="Export CSV"
              variant="subtle"
              disabled={!canExportCsv}
              onPress={onExportCsv}
              leftIcon={<Ionicons name="download-outline" size={16} color={theme.colors.primary} />}
              testID="intelligence-export-csv"
            />
          </View>
        </View>
      </View>

      {/* Data Quality & Transparency */}
      {transparency ? (
        <AppCard variant="tinted" style={{ gap: theme.spacing.xs }}>
          <View style={styles.transparencyHeader}>
            <View style={styles.titleRow}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={theme.colors.primary}
                style={{ marginRight: theme.spacing.xs }}
              />
              <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                Data Quality & Transparency
              </Text>
            </View>
            <Badge
              label={`${transparency.verifiedObservations} Verified`}
              variant={transparency.verifiedObservations > 0 ? 'success' : 'neutral'}
            />
          </View>

          <Text style={[theme.typography.caption, { color: theme.colors.textPrimary }]}>
            Observations: {transparency.totalObservations} total ({transparency.verifiedObservations}{' '}
            verified, {transparency.unverifiedObservations} unverified)
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Markets: {transparency.availableMarketsCount} • Districts:{' '}
            {transparency.availableDistrictsCount} of {transparency.totalNationalDistricts} •
            Period: {transparency.periodLabel}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Last updated:{' '}
            {transparency.lastUpdatedAt ? formatShortDate(transparency.lastUpdatedAt) : 'Not synced yet'}
          </Text>
          <Divider spacingVertical={theme.spacing.xxs} />
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            {transparency.limitationsNote}
          </Text>
        </AppCard>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transparencyHeader: {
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
