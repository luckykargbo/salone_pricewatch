# Phase 5 Data Quality & Transparency Report — Salone PriceWatch

## 1. Metadata Preserved Per Observation (`PriceObservationRecord`)

Every observed market record preserves:
- `commodityId`, `specification`, `price`, `currencyCode`, `unit`
- `marketId`, `marketName`, `districtId`, `districtName`
- `observationDate`, `collectionDate`, `source`
- `verificationStatus` (`VERIFIED` | `UNVERIFIED`), `verificationDate`

## 2. Strict Information Separation Safeguards

1. **Observed Market Prices** are analyzed exclusively in Phase 5.
2. **Official Government Announcements** are never merged into observed-price statistics or CSV exports.
3. **Predicted Prices (Forecasts)** belong to Phase 8 and are never included in historical charts, statistics, or CSV exports.
4. **Unverified Observations** are excluded by default (`verifiedOnly = true`) and disclosed in `DataTransparencySummary`.

## 3. Handling Gaps, Missing Districts & Mixed Dates

- **Chart Gaps:** When consecutive observations are separated by more than 14 days, `HistoricalPriceChart` draws a dashed connector and displays an explicit gap note rather than silently fabricating intermediate points.
- **Mixed Observation Dates:** `MarketComparisonSection` warns citizens whenever compared markets were observed on different dates.
- **Single-Market Districts:** `DistrictComparisonSection` explicitly notes when a district average comes from only 1 market.
- **Offline Cache:** `PriceIntelligenceView` displays a warning banner with the last synchronization date whenever cached records are shown, clarifying they are not real-time observations.

## 4. Current Data-Source Limitations

- No live FastAPI backend or Supabase market-observation database is deployed yet (Supabase `Data Science` project creation awaits 1 free active slot on `luckykargbo`).
- Until live verified market observations are ingested, the Price Intelligence screen renders honest empty states (`No Historical Observations Available`, `Insufficient Data`, `0 Verified`) with zero fabricated records.
