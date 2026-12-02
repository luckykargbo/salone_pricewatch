# Phase 8 — Exploratory Data Analysis (EDA) Report

**Module:** `backend/app/ml/eda.py` (`run_exploratory_analysis`)

---

## 1. Live Database Observation Status

Because **0 verified live market observations** currently exist in Supabase, no real-world Sierra Leone market statistics are claimed in this report. Executing `run_exploratory_analysis()` on the live database returns `observation_count = 0` and `null` descriptive statistics.

## 2. Automated EDA Pipeline Capabilities

Once verified market observations are ingested, `run_exploratory_analysis(df)` computes strictly from actual cleaned records:

- **Central tendency & spread:** `mean`, `median`, `min`, `max`, sample standard deviation (`std`), and Coefficient of Variation (`coefficient_of_variation`, in `%`).
- **Temporal coverage:** `coverage_days` and `avg_days_between_observations` to expose reporting gaps.
- **Spatial coverage:** `unique_markets`, `unique_districts`, per-market breakdown (`market_summary`), and per-district breakdown (`district_summary`).

## 3. Unit-Test Verification

Algorithmic correctness of the EDA module is verified against a deterministic synthetic test series (`n = 15`) in `backend/tests/test_ml_pipeline.py::test_eda_summary_computes_expected_statistics`.
