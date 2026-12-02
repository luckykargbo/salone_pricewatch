import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { AppCard, Badge, EmptyState, ErrorState, LoadingIndicator, SectionHeader } from '@/components';
import { formatLeonePrice, formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { PriceObservationRecord } from '@/types/intelligence';

export interface HistoricalPriceChartProps {
  observations: readonly PriceObservationRecord[];
  unit: string;
  periodLabel: string;
  status: 'idle' | 'loading' | 'ready' | 'error';
  errorMessage?: string | null;
  onRetry?: () => void;
}

const GAP_THRESHOLD_MS = 14 * 24 * 60 * 60 * 1000;

export const HistoricalPriceChart: React.FC<HistoricalPriceChartProps> = ({
  observations,
  unit,
  periodLabel,
  status,
  errorMessage,
  onRetry,
}) => {
  const theme = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const chartWidth = Math.min(560, Math.max(260, screenWidth - 72));
  const chartHeight = 190;
  const padLeft = 16;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 22;

  const geometry = useMemo(() => {
    if (observations.length === 0) return null;

    const prices = observations.map((o) => o.price);
    const minVal = Math.min(...prices);
    const maxVal = Math.max(...prices);
    const spread = maxVal - minVal || 1;
    const minP = Math.max(0, minVal - spread * 0.12);
    const maxP = maxVal + spread * 0.12;
    const rangeP = maxP - minP || 1;

    const innerW = chartWidth - padLeft - padRight;
    const innerH = chartHeight - padTop - padBottom;

    const points = observations.map((obs, idx) => {
      const x =
        observations.length === 1
          ? padLeft + innerW / 2
          : padLeft + (idx / (observations.length - 1)) * innerW;
      const y = padTop + innerH - ((obs.price - minP) / rangeP) * innerH;
      return { x, y, obs };
    });

    const solidSegments: string[] = [];
    const gapSegments: string[] = [];

    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      const deltaMs =
        new Date(curr.obs.observationDate).getTime() -
        new Date(prev.obs.observationDate).getTime();
      const seg = `M ${prev.x.toFixed(1)} ${prev.y.toFixed(1)} L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
      if (deltaMs > GAP_THRESHOLD_MS) {
        gapSegments.push(seg);
      } else {
        solidSegments.push(seg);
      }
    }

    return {
      points,
      solidSegments,
      gapSegments,
      minVal,
      maxVal,
      hasGaps: gapSegments.length > 0,
    };
  }, [observations, chartWidth]);

  const activePoint =
    geometry && selectedIndex !== null && geometry.points[selectedIndex]
      ? geometry.points[selectedIndex]
      : geometry && geometry.points.length > 0
        ? geometry.points[geometry.points.length - 1]
        : null;

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Historical Price Chart"
        subtitle={`Observed market prices (${periodLabel}) • Unit: ${unit}`}
      />

      {status === 'loading' ? (
        <AppCard variant="elevated">
          <LoadingIndicator message="Loading historical observations..." />
        </AppCard>
      ) : status === 'error' ? (
        <ErrorState
          title="Unable to Render Historical Chart"
          description={errorMessage ?? 'Could not load historical price observations.'}
          onRetry={onRetry}
        />
      ) : !geometry || observations.length === 0 ? (
        <EmptyState
          iconName="trending-up-outline"
          title="No Historical Observations Available"
          description={`No verified comparable market observations exist for ${periodLabel}. Charts are drawn only from genuine observed market records — missing periods are never fabricated.`}
        />
      ) : (
        <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
          <View style={styles.axisRow}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              High: {formatLeonePrice(geometry.maxVal)}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              Low: {formatLeonePrice(geometry.minVal)}
            </Text>
          </View>

          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`Historical price chart for ${periodLabel} showing ${observations.length} verified observations ranging from ${formatLeonePrice(geometry.minVal)} to ${formatLeonePrice(geometry.maxVal)} per ${unit}.`}
            testID="historical-price-chart-svg"
            style={styles.svgContainer}
          >
            <Svg width={chartWidth} height={chartHeight}>
              {/* Horizontal reference lines */}
              <Line
                x1={padLeft}
                y1={padTop}
                x2={chartWidth - padRight}
                y2={padTop}
                stroke={theme.colors.divider}
                strokeWidth="1"
              />
              <Line
                x1={padLeft}
                y1={padTop + (chartHeight - padTop - padBottom) / 2}
                x2={chartWidth - padRight}
                y2={padTop + (chartHeight - padTop - padBottom) / 2}
                stroke={theme.colors.divider}
                strokeWidth="1"
                strokeDasharray="4,4"
              />
              <Line
                x1={padLeft}
                y1={chartHeight - padBottom}
                x2={chartWidth - padRight}
                y2={chartHeight - padBottom}
                stroke={theme.colors.border}
                strokeWidth="1"
              />

              {/* Solid observed segments */}
              {geometry.solidSegments.map((d, idx) => (
                <Path
                  key={`solid-${idx}`}
                  d={d}
                  stroke={theme.colors.primary}
                  strokeWidth="2.5"
                  fill="none"
                  strokeLinecap="round"
                />
              ))}

              {/* Dashed segments where observation gap > 14 days (no fake interpolation) */}
              {geometry.gapSegments.map((d, idx) => (
                <Path
                  key={`gap-${idx}`}
                  d={d}
                  stroke={theme.colors.textMuted}
                  strokeWidth="1.8"
                  strokeDasharray="5,5"
                  fill="none"
                />
              ))}

              {/* Observed data points */}
              {geometry.points.map((pt, idx) => {
                const isSelected = activePoint?.obs.id === pt.obs.id;
                return (
                  <Circle
                    key={pt.obs.id}
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 6 : 4}
                    fill={isSelected ? theme.colors.accent : theme.colors.secondary}
                    stroke={theme.colors.surface}
                    strokeWidth="2"
                  />
                );
              })}
            </Svg>
          </View>

          <View style={styles.axisRow}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {formatShortDate(observations[0].observationDate)}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {formatShortDate(observations[observations.length - 1].observationDate)}
            </Text>
          </View>

          {geometry.hasGaps ? (
            <Text style={[theme.typography.caption, { color: theme.colors.warning }]}>
              Dashed segments indicate gaps of more than 14 days without recorded observations;
              missing dates are not interpolated.
            </Text>
          ) : null}

          {/* Interactive point selector strip */}
          {observations.length > 1 ? (
            <View style={styles.pointStrip}>
              {observations.slice(-5).map((obs) => {
                const realIdx = observations.findIndex((o) => o.id === obs.id);
                const selected = activePoint?.obs.id === obs.id;
                return (
                  <Pressable
                    key={obs.id}
                    onPress={() => setSelectedIndex(realIdx)}
                    accessibilityRole="button"
                    accessibilityLabel={`Inspect observation on ${formatShortDate(obs.observationDate)}`}
                    style={[
                      styles.pointPill,
                      {
                        borderRadius: theme.radius.full,
                        backgroundColor: selected
                          ? theme.colors.primarySoft
                          : theme.colors.surfaceMuted,
                        borderColor: selected ? theme.colors.primary : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: selected ? theme.colors.primary : theme.colors.textSecondary },
                      ]}
                    >
                      {formatShortDate(obs.observationDate)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {activePoint ? (
            <View
              style={[
                styles.selectedBox,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderRadius: theme.radius.md,
                  padding: theme.spacing.sm,
                },
              ]}
            >
              <View style={styles.axisRow}>
                <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                  {formatLeonePrice(activePoint.obs.price)} / {activePoint.obs.unit}
                </Text>
                <Badge
                  label={
                    activePoint.obs.verificationStatus === 'VERIFIED' ? 'Verified' : 'Unverified'
                  }
                  variant={
                    activePoint.obs.verificationStatus === 'VERIFIED' ? 'success' : 'warning'
                  }
                />
              </View>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 4 },
                ]}
              >
                {formatShortDate(activePoint.obs.observationDate)} • {activePoint.obs.marketName},{' '}
                {activePoint.obs.districtName} • Source: {activePoint.obs.source}
              </Text>
            </View>
          ) : null}
        </AppCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  axisRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  svgContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pointPill: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 32,
    justifyContent: 'center',
  },
  selectedBox: {},
});
