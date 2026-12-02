import { DISTRICTS } from '@/data/districts';
import {
  AnalysisPeriod,
  CustomDateRange,
  DataTransparencySummary,
  DistrictComparisonEntry,
  MarketComparisonEntry,
  MarketComparisonResult,
  MarketComparisonSort,
  PriceMovementClassification,
  PriceObservationRecord,
  PriceStatisticsResult,
  PriceTrendInsight,
} from '@/types/intelligence';

const STABLE_THRESHOLD_PERCENT = 1.0;

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[\s_-]+/g, ' ').trim();

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function getPeriodLabel(period: AnalysisPeriod, customRange?: CustomDateRange): string {
  switch (period) {
    case '7d':
      return 'Last 7 days';
    case '30d':
      return 'Last 30 days';
    case '3m':
      return 'Last 3 months';
    case '6m':
      return 'Last 6 months';
    case '12m':
      return 'Last 12 months';
    case 'all':
      return 'All available history';
    case 'custom':
      return customRange?.startDate && customRange?.endDate
        ? `${customRange.startDate} to ${customRange.endDate}`
        : 'Custom date range';
  }
}

export function validateCustomDateRange(range: CustomDateRange): string | null {
  if (!ISO_DATE_RE.test(range.startDate) || !ISO_DATE_RE.test(range.endDate)) {
    return 'Enter valid dates in YYYY-MM-DD format.';
  }
  const start = new Date(`${range.startDate}T00:00:00Z`);
  const end = new Date(`${range.endDate}T23:59:59Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'One or both dates are not valid calendar dates.';
  }
  if (start.getTime() > end.getTime()) {
    return 'Start date must be on or before the end date.';
  }
  return null;
}

export function resolveDateBounds(
  period: AnalysisPeriod,
  customRange?: CustomDateRange,
  now: Date = new Date(),
): { startMs: number | null; endMs: number | null; error: string | null } {
  if (period === 'all') {
    return { startMs: null, endMs: null, error: null };
  }

  if (period === 'custom') {
    if (!customRange) {
      return { startMs: null, endMs: null, error: 'Provide both start and end dates.' };
    }
    const err = validateCustomDateRange(customRange);
    if (err) return { startMs: null, endMs: null, error: err };
    return {
      startMs: new Date(`${customRange.startDate}T00:00:00Z`).getTime(),
      endMs: new Date(`${customRange.endDate}T23:59:59Z`).getTime(),
      error: null,
    };
  }

  const endMs = now.getTime();
  const start = new Date(now.getTime());
  if (period === '7d') start.setDate(start.getDate() - 7);
  else if (period === '30d') start.setDate(start.getDate() - 30);
  else if (period === '3m') start.setMonth(start.getMonth() - 3);
  else if (period === '6m') start.setMonth(start.getMonth() - 6);
  else if (period === '12m') start.setFullYear(start.getFullYear() - 1);

  return { startMs: start.getTime(), endMs, error: null };
}

export function isComparableRecord(
  record: PriceObservationRecord,
  referenceUnit: string,
  referenceSpecification: string,
  currencyCode = 'SLE',
): boolean {
  if (!Number.isFinite(record.price) || record.price <= 0) return false;
  if (normalize(record.unit) !== normalize(referenceUnit)) return false;
  if (normalize(record.specification) !== normalize(referenceSpecification)) return false;
  if (normalize(record.currencyCode) !== normalize(currencyCode)) return false;
  const obsTime = new Date(record.observationDate).getTime();
  return !Number.isNaN(obsTime);
}

export function filterObservations(
  records: readonly PriceObservationRecord[],
  options: {
    referenceUnit: string;
    referenceSpecification: string;
    currencyCode?: string;
    verifiedOnly?: boolean;
    districtId?: string | null;
    marketId?: string | null;
    period: AnalysisPeriod;
    customRange?: CustomDateRange;
    now?: Date;
  },
): {
  comparable: PriceObservationRecord[];
  excludedCount: number;
  dateError: string | null;
} {
  const { startMs, endMs, error } = resolveDateBounds(
    options.period,
    options.customRange,
    options.now,
  );
  if (error) {
    return { comparable: [], excludedCount: records.length, dateError: error };
  }

  const currency = options.currencyCode ?? 'SLE';
  const verifiedOnly = options.verifiedOnly ?? true;
  const comparable: PriceObservationRecord[] = [];
  let excludedCount = 0;

  for (const record of records) {
    if (options.districtId && record.districtId !== options.districtId) continue;
    if (options.marketId && record.marketId !== options.marketId) continue;

    const obsMs = new Date(record.observationDate).getTime();
    if (Number.isNaN(obsMs)) {
      excludedCount += 1;
      continue;
    }
    if (startMs !== null && obsMs < startMs) continue;
    if (endMs !== null && obsMs > endMs) continue;

    if (verifiedOnly && record.verificationStatus !== 'VERIFIED') {
      excludedCount += 1;
      continue;
    }

    if (!isComparableRecord(record, options.referenceUnit, options.referenceSpecification, currency)) {
      excludedCount += 1;
      continue;
    }

    comparable.push(record);
  }

  comparable.sort(
    (a, b) => new Date(a.observationDate).getTime() - new Date(b.observationDate).getTime(),
  );

  return { comparable, excludedCount, dateError: null };
}

export function calculateMedian(sortedNumbers: readonly number[]): number | null {
  if (sortedNumbers.length === 0) return null;
  const mid = Math.floor(sortedNumbers.length / 2);
  if (sortedNumbers.length % 2 === 1) {
    return Number(sortedNumbers[mid].toFixed(2));
  }
  return Number(((sortedNumbers[mid - 1] + sortedNumbers[mid]) / 2).toFixed(2));
}

export function calculatePercentageChange(
  previousPrice: number | null,
  currentPrice: number | null,
): number | null {
  if (previousPrice === null || currentPrice === null) return null;
  if (!Number.isFinite(previousPrice) || !Number.isFinite(currentPrice)) return null;
  if (previousPrice <= 0) return null;
  return Number((((currentPrice - previousPrice) / previousPrice) * 100).toFixed(2));
}

export function classifyMovement(
  observationCount: number,
  percentageChange: number | null,
): { classification: PriceMovementClassification; reason: string } {
  if (observationCount < 2 || percentageChange === null) {
    return {
      classification: 'INSUFFICIENT_DATA',
      reason:
        observationCount === 0
          ? 'No verified comparable observations exist for the selected period.'
          : 'At least two comparable verified observations are required to classify movement.',
    };
  }

  if (percentageChange >= STABLE_THRESHOLD_PERCENT) {
    return {
      classification: 'INCREASING',
      reason: `Latest comparable price is +${percentageChange.toFixed(1)}% above the previous comparable observation.`,
    };
  }

  if (percentageChange <= -STABLE_THRESHOLD_PERCENT) {
    return {
      classification: 'DECREASING',
      reason: `Latest comparable price is ${percentageChange.toFixed(1)}% below the previous comparable observation.`,
    };
  }

  return {
    classification: 'STABLE',
    reason: `Latest comparable price changed by ${percentageChange >= 0 ? '+' : ''}${percentageChange.toFixed(1)}% (within ±${STABLE_THRESHOLD_PERCENT}% stability threshold).`,
  };
}

export function computePriceStatistics(
  comparableChronological: readonly PriceObservationRecord[],
  excludedCount: number,
  unit: string,
  specification: string,
  currencyCode = 'SLE',
): PriceStatisticsResult {
  const count = comparableChronological.length;
  if (count === 0) {
    const { classification, reason } = classifyMovement(0, null);
    return {
      min: null,
      max: null,
      average: null,
      median: null,
      latest: null,
      previousComparable: null,
      absoluteChange: null,
      percentageChange: null,
      observationCount: 0,
      excludedCount,
      classification,
      classificationReason: reason,
      unit,
      specification,
      currencyCode,
      periodStart: null,
      periodEnd: null,
    };
  }

  const prices = comparableChronological.map((r) => r.price);
  const sortedPrices = [...prices].sort((a, b) => a - b);
  const min = Number(sortedPrices[0].toFixed(2));
  const max = Number(sortedPrices[sortedPrices.length - 1].toFixed(2));
  const sum = prices.reduce((acc, val) => acc + val, 0);
  const average = Number((sum / count).toFixed(2));
  const median = calculateMedian(sortedPrices);

  const latest = Number(comparableChronological[count - 1].price.toFixed(2));
  const previousComparable =
    count >= 2 ? Number(comparableChronological[count - 2].price.toFixed(2)) : null;
  const absoluteChange =
    previousComparable !== null ? Number((latest - previousComparable).toFixed(2)) : null;
  const percentageChange = calculatePercentageChange(previousComparable, latest);

  const { classification, reason } = classifyMovement(count, percentageChange);

  return {
    min,
    max,
    average,
    median,
    latest,
    previousComparable,
    absoluteChange,
    percentageChange,
    observationCount: count,
    excludedCount,
    classification,
    classificationReason: reason,
    unit,
    specification,
    currencyCode,
    periodStart: comparableChronological[0].observationDate,
    periodEnd: comparableChronological[count - 1].observationDate,
  };
}

export function buildMarketComparison(
  records: readonly PriceObservationRecord[],
  referenceUnit: string,
  referenceSpecification: string,
  currencyCode = 'SLE',
  sortBy: MarketComparisonSort = 'lowest',
  districtId: string | null = null,
): MarketComparisonResult {
  let excludedIncompatibleCount = 0;
  const latestByMarket = new Map<string, PriceObservationRecord>();

  for (const record of records) {
    if (districtId && record.districtId !== districtId) continue;
    if (record.verificationStatus !== 'VERIFIED') {
      excludedIncompatibleCount += 1;
      continue;
    }
    if (!isComparableRecord(record, referenceUnit, referenceSpecification, currencyCode)) {
      excludedIncompatibleCount += 1;
      continue;
    }

    const existing = latestByMarket.get(record.marketId);
    if (
      !existing ||
      new Date(record.observationDate).getTime() > new Date(existing.observationDate).getTime()
    ) {
      latestByMarket.set(record.marketId, record);
    }
  }

  const entries: MarketComparisonEntry[] = Array.from(latestByMarket.values()).map((r) => ({
    marketId: r.marketId,
    marketName: r.marketName,
    districtId: r.districtId,
    districtName: r.districtName,
    latestPrice: r.price,
    currencyCode: r.currencyCode,
    unit: r.unit,
    specification: r.specification,
    observationDate: r.observationDate,
    source: r.source,
    verificationStatus: r.verificationStatus,
  }));

  if (sortBy === 'lowest') {
    entries.sort((a, b) => a.latestPrice - b.latestPrice || a.marketName.localeCompare(b.marketName));
  } else if (sortBy === 'highest') {
    entries.sort((a, b) => b.latestPrice - a.latestPrice || a.marketName.localeCompare(b.marketName));
  } else {
    entries.sort((a, b) => a.marketName.localeCompare(b.marketName));
  }

  const uniqueDates = new Set(entries.map((e) => e.observationDate.slice(0, 10)));
  return {
    entries,
    excludedIncompatibleCount,
    hasMixedObservationDates: uniqueDates.size > 1,
  };
}

export function buildDistrictComparison(
  comparableVerified: readonly PriceObservationRecord[],
): DistrictComparisonEntry[] {
  const byDistrict = new Map<
    string,
    {
      districtName: string;
      prices: number[];
      markets: Set<string>;
      latestDate: string;
      currencyCode: string;
      unit: string;
    }
  >();

  for (const r of comparableVerified) {
    const existing = byDistrict.get(r.districtId);
    if (!existing) {
      byDistrict.set(r.districtId, {
        districtName: r.districtName,
        prices: [r.price],
        markets: new Set([r.marketId]),
        latestDate: r.observationDate,
        currencyCode: r.currencyCode,
        unit: r.unit,
      });
    } else {
      existing.prices.push(r.price);
      existing.markets.add(r.marketId);
      if (new Date(r.observationDate).getTime() > new Date(existing.latestDate).getTime()) {
        existing.latestDate = r.observationDate;
      }
    }
  }

  return Array.from(byDistrict.entries())
    .map(([districtId, group]) => {
      const avg = Number(
        (group.prices.reduce((a, b) => a + b, 0) / group.prices.length).toFixed(2),
      );
      const marketCount = group.markets.size;
      return {
        districtId,
        districtName: group.districtName,
        averagePrice: avg,
        observationCount: group.prices.length,
        marketCount,
        latestObservationDate: group.latestDate,
        currencyCode: group.currencyCode,
        unit: group.unit,
        coverageNote:
          marketCount === 1
            ? 'Based on 1 market only — does not represent a district-wide average.'
            : `Calculated from ${marketCount} observed markets in ${group.districtName}.`,
      };
    })
    .sort((a, b) => a.districtName.localeCompare(b.districtName));
}

export function generateTrendInsights(
  stats: PriceStatisticsResult,
  marketComparison: MarketComparisonResult,
  districtComparison: readonly DistrictComparisonEntry[],
  periodLabel: string,
): PriceTrendInsight[] {
  const insights: PriceTrendInsight[] = [];

  if (stats.classification === 'INSUFFICIENT_DATA') {
    insights.push({
      id: 'insufficient-trend',
      text: 'Historical data is insufficient to establish a reliable price trend for the selected period.',
      basis: `${stats.observationCount} comparable verified observation(s) in ${periodLabel}.`,
    });
  } else if (stats.percentageChange !== null) {
    const absPct = Math.abs(stats.percentageChange).toFixed(1);
    if (stats.classification === 'INCREASING') {
      insights.push({
        id: 'movement-up',
        text: `The observed price increased by ${absPct}% compared with the previous comparable observation.`,
        basis: `Period: ${periodLabel} (${stats.observationCount} observations, unit: ${stats.unit}).`,
      });
    } else if (stats.classification === 'DECREASING') {
      insights.push({
        id: 'movement-down',
        text: `The observed price decreased by ${absPct}% compared with the previous comparable observation.`,
        basis: `Period: ${periodLabel} (${stats.observationCount} observations, unit: ${stats.unit}).`,
      });
    } else {
      insights.push({
        id: 'movement-stable',
        text: `The observed price remained stable (${stats.percentageChange >= 0 ? '+' : ''}${stats.percentageChange.toFixed(1)}%) compared with the previous comparable observation.`,
        basis: `Period: ${periodLabel} (${stats.observationCount} observations, unit: ${stats.unit}).`,
      });
    }
  }

  if (marketComparison.entries.length >= 2) {
    const prices = marketComparison.entries.map((e) => e.latestPrice);
    const spread = Number((Math.max(...prices) - Math.min(...prices)).toFixed(2));
    if (spread > 0) {
      insights.push({
        id: 'market-spread',
        text: `Prices varied by NLe ${spread.toFixed(2)} per ${stats.unit} across the ${marketComparison.entries.length} available markets.`,
        basis: marketComparison.hasMixedObservationDates
          ? 'Note: market observations were collected on different dates.'
          : 'All compared markets share the same observation date.',
      });
    }
  } else if (marketComparison.entries.length === 1) {
    insights.push({
      id: 'single-market',
      text: `Only 1 market (${marketComparison.entries[0].marketName}) has verified observations for this period.`,
      basis: `District coverage: ${districtComparison.length} of ${DISTRICTS.length} districts.`,
    });
  }

  return insights;
}

export function buildDataTransparencySummary(
  allRecords: readonly PriceObservationRecord[],
  periodLabel: string,
  lastUpdatedAt: string | null,
): DataTransparencySummary {
  const verified = allRecords.filter((r) => r.verificationStatus === 'VERIFIED').length;
  const unverified = allRecords.length - verified;
  const markets = new Set(allRecords.map((r) => r.marketId));
  const districts = new Set(allRecords.map((r) => r.districtId));

  return {
    totalObservations: allRecords.length,
    verifiedObservations: verified,
    unverifiedObservations: unverified,
    availableMarketsCount: markets.size,
    availableDistrictsCount: districts.size,
    totalNationalDistricts: DISTRICTS.length,
    periodLabel,
    lastUpdatedAt,
    limitationsNote:
      allRecords.length === 0
        ? 'No observed market records are available for this commodity yet. Official announcements and future forecasts are excluded from historical market statistics.'
        : `Coverage includes ${districts.size} of ${DISTRICTS.length} Sierra Leone districts. Missing districts are not estimated or interpolated.`,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Exports genuine observed historical records to RFC-4180 CSV.
 * Never includes predictions or official government announcements.
 */
export function buildHistoricalCsv(
  commodityName: string,
  unit: string,
  periodLabel: string,
  records: readonly PriceObservationRecord[],
): string {
  const headers = [
    'Commodity',
    'Specification',
    'Analysis Period',
    'Observation Date',
    'Price',
    'Currency',
    'Unit',
    'Market',
    'District',
    'Data Source',
    'Verification Status',
  ];

  const rows = records.map((r) =>
    [
      commodityName,
      r.specification,
      periodLabel,
      r.observationDate,
      r.price.toFixed(2),
      r.currencyCode,
      unit,
      r.marketName,
      r.districtName,
      r.source,
      r.verificationStatus,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function buildShareSummaryText(
  commodityName: string,
  periodLabel: string,
  stats: PriceStatisticsResult,
): string {
  const lines = [
    `Salone PriceWatch — Price Intelligence Summary`,
    `Commodity: ${commodityName} (${stats.unit})`,
    `Period: ${periodLabel}`,
    `Classification: ${stats.classification.replace('_', ' ')}`,
    `Verified Observations: ${stats.observationCount}`,
  ];
  if (stats.latest !== null) {
    lines.push(`Latest Observed Price: NLe ${stats.latest.toFixed(2)} / ${stats.unit}`);
  }
  if (stats.average !== null && stats.median !== null) {
    lines.push(
      `Average: NLe ${stats.average.toFixed(2)} | Median: NLe ${stats.median.toFixed(2)}`,
    );
  }
  if (stats.min !== null && stats.max !== null) {
    lines.push(`Range: NLe ${stats.min.toFixed(2)} – NLe ${stats.max.toFixed(2)}`);
  }
  lines.push('Note: Observed market prices only (not official announcements or forecasts).');
  return lines.join('\n');
}
