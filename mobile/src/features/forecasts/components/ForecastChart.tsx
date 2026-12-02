import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Text as SvgText } from 'react-native-svg';

import { formatLeonePrice } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { ForecastPricePoint, HistoricalPricePoint } from '@/types/forecasts';

export interface ForecastChartProps {
  historicalPoints: HistoricalPricePoint[];
  forecastPoints: ForecastPricePoint[];
  currency: string;
  uncertaintyAvailable: boolean;
}

const CHART_WIDTH = 320;
const CHART_HEIGHT = 200;
const PAD_LEFT = 54;
const PAD_RIGHT = 16;
const PAD_TOP = 18;
const PAD_BOTTOM = 30;

export const ForecastChart: React.FC<ForecastChartProps> = ({
  historicalPoints,
  forecastPoints,
  currency,
  uncertaintyAvailable,
}) => {
  const theme = useTheme();

  const geometry = useMemo(() => {
    const totalCount = historicalPoints.length + forecastPoints.length;
    if (totalCount === 0) return null;

    const allPrices: number[] = [
      ...historicalPoints.map((p) => p.price),
      ...forecastPoints.map((p) => p.predictedPrice),
    ];
    if (uncertaintyAvailable) {
      forecastPoints.forEach((p) => {
        if (p.lowerBound !== null) allPrices.push(p.lowerBound);
        if (p.upperBound !== null) allPrices.push(p.upperBound);
      });
    }

    const rawMin = Math.min(...allPrices);
    const rawMax = Math.max(...allPrices);
    const span = rawMax - rawMin || Math.max(1, rawMax * 0.1);
    const minVal = Math.max(0, rawMin - span * 0.12);
    const maxVal = rawMax + span * 0.12;

    const plotW = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
    const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

    const xAt = (idx: number) =>
      totalCount === 1
        ? PAD_LEFT + plotW / 2
        : PAD_LEFT + (idx / (totalCount - 1)) * plotW;

    const yAt = (val: number) =>
      PAD_TOP + plotH - ((val - minVal) / (maxVal - minVal || 1)) * plotH;

    const histCoords = historicalPoints.map((pt, i) => ({
      x: xAt(i),
      y: yAt(pt.price),
      date: pt.date,
      price: pt.price,
    }));

    const fcStartIdx = historicalPoints.length;
    const fcCoords = forecastPoints.map((pt, i) => ({
      x: xAt(fcStartIdx + i),
      y: yAt(pt.predictedPrice),
      lowerY: pt.lowerBound !== null ? yAt(pt.lowerBound) : null,
      upperY: pt.upperBound !== null ? yAt(pt.upperBound) : null,
      date: pt.targetDate,
      price: pt.predictedPrice,
    }));

    const histPath = histCoords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    // Connect dashed forecast line smoothly from last observed point if available
    const fcLinePoints =
      histCoords.length > 0 && fcCoords.length > 0
        ? [histCoords[histCoords.length - 1], ...fcCoords]
        : fcCoords;

    const fcPath = fcLinePoints
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    // Uncertainty polygon points
    let bandPolygon = '';
    if (uncertaintyAvailable && fcCoords.length > 0) {
      const withBounds = fcCoords.filter((c) => c.lowerY !== null && c.upperY !== null);
      if (withBounds.length > 0) {
        const anchor = histCoords.length > 0 ? histCoords[histCoords.length - 1] : null;
        const upperChain = [
          ...(anchor ? [`${anchor.x.toFixed(1)},${anchor.y.toFixed(1)}`] : []),
          ...withBounds.map((c) => `${c.x.toFixed(1)},${(c.upperY as number).toFixed(1)}`),
        ];
        const lowerChain = [...withBounds]
          .reverse()
          .map((c) => `${c.x.toFixed(1)},${(c.lowerY as number).toFixed(1)}`);
        bandPolygon = [...upperChain, ...lowerChain].join(' ');
      }
    }

    const dividerX =
      histCoords.length > 0 && fcCoords.length > 0
        ? histCoords[histCoords.length - 1].x
        : null;

    const yTicks = [maxVal, (maxVal + minVal) / 2, minVal].map((v) => ({
      val: v,
      y: yAt(v),
    }));

    return {
      histCoords,
      fcCoords,
      histPath,
      fcPath,
      bandPolygon,
      dividerX,
      yTicks,
      firstDate: historicalPoints[0]?.date ?? forecastPoints[0]?.targetDate ?? '',
      lastDate:
        forecastPoints[forecastPoints.length - 1]?.targetDate ??
        historicalPoints[historicalPoints.length - 1]?.date ??
        '',
    };
  }, [historicalPoints, forecastPoints, uncertaintyAvailable]);

  if (!geometry) {
    return null;
  }

  const currencyLabel = currency === 'SLE' ? 'NLe' : currency;

  return (
    <View testID="forecast-chart-container" style={{ gap: theme.spacing.sm }}>
      <Svg
        width="100%"
        height={CHART_HEIGHT}
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        accessibilityLabel="Historical observed prices and statistical price forecast chart"
      >
        {/* Horizontal gridlines & Y labels */}
        {geometry.yTicks.map((tick, idx) => (
          <React.Fragment key={idx}>
            <Line
              x1={PAD_LEFT}
              y1={tick.y}
              x2={CHART_WIDTH - PAD_RIGHT}
              y2={tick.y}
              stroke={theme.colors.border}
              strokeWidth={1}
              strokeDasharray="2 3"
            />
            <SvgText
              x={PAD_LEFT - 6}
              y={tick.y + 4}
              fontSize={9}
              fill={theme.colors.textSecondary}
              textAnchor="end"
            >
              {formatLeonePrice(Math.round(tick.val), currencyLabel)}
            </SvgText>
          </React.Fragment>
        ))}

        {/* Uncertainty band */}
        {geometry.bandPolygon ? (
          <Polygon
            points={geometry.bandPolygon}
            fill={theme.colors.accent}
            fillOpacity={0.16}
          />
        ) : null}

        {/* Forecast Start vertical divider */}
        {geometry.dividerX !== null ? (
          <>
            <Line
              x1={geometry.dividerX}
              y1={PAD_TOP}
              x2={geometry.dividerX}
              y2={CHART_HEIGHT - PAD_BOTTOM}
              stroke={theme.colors.textMuted}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            <SvgText
              x={Math.min(geometry.dividerX + 4, CHART_WIDTH - 78)}
              y={PAD_TOP + 10}
              fontSize={8.5}
              fill={theme.colors.textSecondary}
              fontWeight="600"
            >
              Forecast Start
            </SvgText>
          </>
        ) : null}

        {/* Solid historical observed line */}
        {geometry.histPath ? (
          <Path
            d={geometry.histPath}
            fill="none"
            stroke={theme.colors.primary}
            strokeWidth={2.5}
          />
        ) : null}

        {/* Dashed predicted forecast line */}
        {geometry.fcPath ? (
          <Path
            d={geometry.fcPath}
            fill="none"
            stroke={theme.colors.accent}
            strokeWidth={2.5}
            strokeDasharray="6 4"
          />
        ) : null}

        {/* Data point markers */}
        {geometry.histCoords.map((pt, idx) => (
          <Circle
            key={`h-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={3}
            fill={theme.colors.primary}
          />
        ))}
        {geometry.fcCoords.map((pt, idx) => (
          <Circle
            key={`f-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={3.5}
            fill={theme.colors.surface}
            stroke={theme.colors.accent}
            strokeWidth={2}
          />
        ))}

        {/* X axis start & end labels */}
        <SvgText
          x={PAD_LEFT}
          y={CHART_HEIGHT - 8}
          fontSize={9}
          fill={theme.colors.textSecondary}
          textAnchor="start"
        >
          {geometry.firstDate}
        </SvgText>
        <SvgText
          x={CHART_WIDTH - PAD_RIGHT}
          y={CHART_HEIGHT - 8}
          fontSize={9}
          fill={theme.colors.textSecondary}
          textAnchor="end"
        >
          {geometry.lastDate}
        </SvgText>
      </Svg>

      {/* Legend strictly separating observed vs predicted vs uncertainty */}
      <View style={[styles.legendRow, { gap: theme.spacing.md }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSolid, { backgroundColor: theme.colors.primary }]} />
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Observed Market Price
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDashed, { borderColor: theme.colors.accent }]} />
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Statistical Forecast
          </Text>
        </View>
        {uncertaintyAvailable ? (
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendBand,
                { backgroundColor: theme.colors.accent, opacity: 0.3 },
              ]}
            />
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              95% Uncertainty Range
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSolid: {
    width: 16,
    height: 3,
    borderRadius: 2,
  },
  legendDashed: {
    width: 16,
    height: 0,
    borderTopWidth: 2.5,
    borderStyle: 'dashed',
  },
  legendBand: {
    width: 14,
    height: 10,
    borderRadius: 3,
  },
});
