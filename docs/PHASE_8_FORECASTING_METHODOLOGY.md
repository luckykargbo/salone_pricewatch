# Phase 8 — Forecasting Methodology

**Modules:** `backend/app/ml/models.py`, `backend/app/ml/train.py`, `backend/app/services/forecast_store.py`, `backend/app/main.py`

---

## 1. End-to-End Pipeline Architecture

1. **Offline Training (`python -m app.ml.train`):**
   - Loads verified market observations from exported JSON/database snapshot.
   - Runs `prepare_forecast_dataset()` -> `evaluate_data_sufficiency()` -> `build_time_series_features()` -> `evaluate_models_chronologically()` -> `generate_commodity_forecast()`.
   - Persists model metadata, validation metrics, and pre-generated forecasts.
2. **Online Serving (`backend/app/main.py` + `ForecastStore`):**
   - FastAPI serves read-only pre-generated forecasts with TTL caching (`300s`).
   - **Zero training occurs during HTTP requests.**
   - `POST /api/v1/forecasts/admin/retrain` is strictly protected (`401`/`403`) so mobile clients can never trigger retraining or modify authoritative predictions.
3. **Mobile Presentation (`mobile/src/features/forecasts/`):**
   - Strictly consumes backend API JSON via `fetchCommodityForecast()`.
   - Zero ML libraries or forecasting calculations exist inside React Native.
   - Caches fetched responses in AsyncStorage for resilience and falls back honestly to `INSUFFICIENT_HISTORICAL_DATA` when no backend URL is configured.

## 2. Multi-Step Horizon & Uncertainty Intervals

- **Horizons:** `7` days (daily steps), `14` days (weekly steps), `30` days (weekly steps).
- **Recursive generation:** Tree-based models recursively update past lag/rolling features using prior step predictions; baseline/SES models roll forward their level estimates.
- **Empirical 95% Prediction Intervals:** Computed from holdout validation residual standard deviation (`residual_std`, `ddof=1`) when `len(residuals) >= 3` and `residual_std > 0`, widening with horizon via `1.96 * residual_std * sqrt(step)`, floored at `0.01 SLE`. When residuals are insufficient, `uncertainty_available = false` and bounds are omitted (`null`) rather than fabricated.
