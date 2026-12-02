# Phase 8 — Feature Engineering Report

**Module:** `backend/app/ml/features.py` (`build_time_series_features`, `FEATURE_COLUMNS`)

---

## 1. Leakage-Free Design Principle

Time-series forecasting is vulnerable to look-ahead data leakage if target values at time `t` or `t+k` influence features for row `t`. Every price-derived feature in `build_time_series_features()` is computed strictly on `daily["price"].shift(1)` (or greater lag) after ascending chronological sorting.

## 2. Engineered Features (`FEATURE_COLUMNS`)

| Feature | Formula / Definition | Purpose |
|---|---|---|
| `lag_1` | `price.shift(1)` | Most recent prior observed price |
| `lag_2` | `price.shift(2)` | Two-period prior observed price |
| `lag_3` | `price.shift(3)` | Three-period prior observed price |
| `pct_change_1` | `(lag_1 - lag_2) / lag_2` (zero-safe) | Recent price momentum |
| `rolling_mean_3` | Mean of `[lag_1, lag_2, lag_3]` | Short-term local level |
| `rolling_std_3` | Std dev of `[lag_1, lag_2, lag_3]` | Short-term price volatility |
| `month` | Calendar month (`1..12`) | Seasonal harvest/rainy-season proxy |
| `quarter` | Calendar quarter (`1..4`) | Macro seasonal cycle |
| `day_of_week` | `dt.day_of_week` (`0..6`) | Weekly market-day effects |
| `days_since_prev` | Days elapsed since previous observation | Irregular observation spacing |

## 3. Data Leakage Verification

`backend/tests/test_ml_pipeline.py::test_feature_engineering_has_no_data_leakage` perturbs the price at index `t = 10` to `99999.0` and asserts that **every single feature** across rows `0..10` remains bit-for-bit identical.
