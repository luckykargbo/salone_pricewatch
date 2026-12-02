# Phase 8 — Data Science Specification

**Project:** Salone PriceWatch — A Data-Driven National Essential Commodity Price Monitoring, Forecasting and Public Notification System for Sierra Leone  
**Phase:** 8 of 10  
**Architecture:** Python 3 + FastAPI + pandas + NumPy + scikit-learn (backend); Supabase PostgreSQL (database); React Native + Expo SDK 58 (read-only mobile consumer)

---

## 1. Problem Formulation

Salone PriceWatch forecasts short-term essential commodity prices in Sierra Leone (New Leone — SLE / NLe) across three selectable horizons: **7 days**, **14 days**, and **30 days**, at three possible granularities:

- **Commodity-level** (comparable verified national observations)
- **District-level** (16 Sierra Leone districts)
- **Market-level** (individual named markets)

Every forecast is strictly a **statistical estimate** derived from verified historical market observations. It is **never** presented as an observed market price or an official government price announcement.

## 2. Strict Three-Way Data Separation

| Data Domain | Source of Truth | Allowed as ML Training Input? |
|---|---|---|
| **Observed Market Prices** | `price_observations` (`verification_status = 'VERIFIED'`) | Yes (after unit/specification validation) |
| **Official Government Announcements** | `government_announcements` | **No** — strictly excluded from training |
| **Statistical Price Forecasts** | `price_forecasts` | **No** — prior predictions are never recycled as ground truth |

## 3. Data Sufficiency Gate

Before any model is trained or evaluated, `evaluate_data_sufficiency()` in `backend/app/ml/models.py` enforces:

1. **Minimum verified observations:** `>= 10`
2. **Minimum chronological span:** `>= 28` days
3. **Maximum weekly missingness ratio:** `<= 40%`
4. **Unit & specification consistency:** 100% match with reference unit/specification and currency (`SLE`)
5. **Validation error gate:** Winning model `sMAPE <= 45%`

If any gate fails, the backend returns an explicit availability status (`INSUFFICIENT_HISTORICAL_DATA`, `DATA_QUALITY_ISSUE`, or `MODEL_PERFORMANCE_INADEQUATE`) with an empty `forecast_points` list.

## 4. Database Schema (Supabase PostgreSQL)

Applied via migration `salone_pricewatch_phase_8_forecasting_tables` on project `Data Science` (`elrxtaecahuiqndywdbh`):

- `public.forecast_models` — Versioned model registry (`model_type`, `version`, `hyperparameters`, `status`)
- `public.forecast_runs` — Audit log of offline training jobs (`trigger_source`, `started_at`, `completed_at`, `status`)
- `public.price_forecasts` — Pre-generated point estimates and prediction interval bounds (`target_date`, `predicted_price`, `lower_bound`, `upper_bound`, `availability_status`)
- `public.forecast_evaluations` — Chronological validation metrics (`mae`, `rmse`, `mape`, `smape`, `validation_sample_size`, `is_selected`)

All four tables have Row Level Security (RLS) enabled with read-only public access and zero client-side write policies.
