# Phase 5 Price Intelligence Specification — Salone PriceWatch

**Route:** `/prices/intelligence` (`mobile/src/app/prices/intelligence.tsx`)  
**Entry Points:**
1. **"View Full Price History"** button on Commodity Detail (`mobile/src/app/prices/[commodityId].tsx`), pre-selecting the current commodity.
2. **Price Intelligence** analytics icon button in the Essential Commodities header (`mobile/src/app/(tabs)/prices.tsx`).

---

## 1. Screen Architecture (`PriceIntelligenceView`)

| Section | Component | Capabilities |
| --- | --- | --- |
| **Commodity Selector** | `PriceIntelligenceView` + searchable modal | Search by name or alternative/Krio spellings, filter by all 12 categories, view specification & unit, clear selection. |
| **Location Scope** | `PriceIntelligenceView` | Switch between All Markets, any of Sierra Leone's 16 districts (`DISTRICTS`), or individual observed markets. Never implies every district has data. |
| **Analysis Period** | `PriceIntelligenceView` | `7D`, `30D`, `3M`, `6M`, `12M`, `All`, and `Custom` (`YYYY-MM-DD` start/end with inline validation) + `Verified only` toggle. |
| **Historical Price Chart** | `HistoricalPriceChart.tsx` | Responsive `react-native-svg` time-series line chart in `SLE` (`NLe`), readable dates, interactive observation inspection pills, dashed gap indicator for >14-day gaps (no silent interpolation), loading/empty/error states, accessible summary. |
| **Price Statistics & Movement** | `PriceStatisticsGrid.tsx` | All 9 metrics (Min, Max, Average, Median, Latest, Previous Comparable, Absolute Change, Percentage Change, Sample Size) + Movement badge (`Increasing`, `Decreasing`, `Stable`, `Insufficient Data`). |
| **Market Comparison** | `MarketComparisonSection.tsx` | Latest verified comparable price per market, sortable (`Lowest`, `Highest`, `A–Z`), excludes incompatible units/specs, warns when observation dates differ. |
| **District Comparison** | `DistrictComparisonSection.tsx` | District averages, observation counts, latest date, tap-to-filter district, explicit single-market caveat (`"Based on 1 market only — does not represent a district-wide average"`). |
| **Insights, Export & Transparency** | `InsightsAndTransparency.tsx` | Data-traceable plain-language insights, native Share Summary & RFC-4180 CSV Export (excluding forecasts), and Data Quality & Transparency card. |

---

## 2. Planned Backend Endpoints (`priceIntelligenceService.ts`)

- `GET /api/v1/prices/history?commodity_id=<id>&period=<p>&district_id=<d>&market_id=<m>&start_date=<s>&end_date=<e>`
- Designed to complement future server-side aggregation endpoints:
  - `GET /api/v1/prices/statistics`
  - `GET /api/v1/prices/market-comparison`
  - `GET /api/v1/prices/district-comparison`
  - `GET /api/v1/prices/data-coverage`
- Implements `AbortController` request cancellation on parameter changes and AsyncStorage caching (`@salone_pricewatch/intelligence_cache_v1:*`) with explicit offline/cached banner.
