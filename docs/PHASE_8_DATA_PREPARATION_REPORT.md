# Phase 8 — Data Preparation Report

**Module:** `backend/app/ml/data_prep.py` (`prepare_forecast_dataset`, `DataCleaningReport`)

---

## 1. Current Production Dataset Status

As of Phase 8 completion, the live Supabase PostgreSQL database (`elrxtaecahuiqndywdbh`) contains **0 verified historical market-price observations** in `public.price_observations`. In strict compliance with project data integrity rules, **no historical prices have been fabricated or seeded**.

## 2. Cleaning & Validation Rules

`prepare_forecast_dataset()` processes raw observation records without mutating source data and produces both a chronologically ordered `pandas.DataFrame` and an auditable `DataCleaningReport`:

1. **Commodity filtering:** Keeps only records matching the target `commodity_id`.
2. **Non-market exclusion:** Rejects any record whose `record_type` is not `market_observation` / `observed` (blocking official announcements and prior forecasts).
3. **Verification gate:** When `verified_only=True` (default), rejects any observation without `verification_status == 'VERIFIED'`.
4. **Price validity:** Rejects missing, non-numeric, `NaN`, zero, or negative prices (`price <= 0`).
5. **Date validity:** Parses timestamps in UTC (`pd.to_datetime(..., utc=True, errors="coerce")`) and rejects invalid dates.
6. **Unit, specification & currency consistency:** Enforces exact normalized match on `unit`, `specification`, and `currency_code` (`SLE`). Never mixes e.g. `1 kg` with `50 kg bag`.
7. **Deduplication:** Drops exact duplicates on `(commodity_id, market_id, observation_date, price)`.
8. **Chronological ordering:** Sorts strictly ascending by `observation_date`.
9. **Coverage & missingness audit:** Computes `coverage_days` and weekly `missing_ratio`.

## 3. Verification

All exclusion rules and chronological ordering invariants are verified by `test_data_preparation_filters_duplicates_invalid_unverified_and_non_market` in `backend/tests/test_ml_pipeline.py`.
