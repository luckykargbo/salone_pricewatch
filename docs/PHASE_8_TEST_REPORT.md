# Phase 8 — Automated Test Report

**Verification Date:** 2026-12-02  
**Status:** ALL SUITES PASSING (0 failures)

---

## 1. Python Backend & ML Pipeline (`pytest`)

Command: `backend\.venv\Scripts\python.exe -m pytest -v`  
Result: **14 / 14 passed** (`0 failed`, `7.24s`)

| Test Suite | Tests Passed | Scope Covered |
|---|---|---|
| `backend/tests/test_ml_pipeline.py` | 6 / 6 | Cleaning/dedup/unit/spec/verification/non-market exclusion; EDA statistics; strict zero-leakage feature perturbation test; zero-safe MAE/RMSE/MAPE/sMAPE; insufficient-data gate; chronological 5-model evaluation & 95% empirical prediction intervals |
| `backend/tests/test_forecast_api.py` | 8 / 8 | `/health`, `/api/v1/forecasts`, `/commodity/{id}` (valid + 404), `/market/{id}` (valid + 400), `/district/{id}` (valid + 404), `/models/performance`, `/data-sufficiency`, `/coverage`, `/{forecast_id}` (found + 404), `ForecastStore` TTL caching, and `POST /admin/retrain` authorization guard (`401`/`403`) |

CLI Verification: `backend\.venv\Scripts\python.exe -m app.ml.train --help` -> Exit code `0`.

## 2. Mobile Application (`TypeScript`, `ESLint`, `Jest`, `Expo Export`)

| Check | Command | Result |
|---|---|---|
| TypeScript | `npm.cmd run typecheck` (`tsc --noEmit`) | **PASS** (0 errors) |
| ESLint | `npm.cmd run lint` (`expo lint`) | **PASS** (0 errors, 12 pre-existing test-mock warnings) |
| Jest Test Suites | `npm.cmd test` (`jest --watchAll=false`) | **PASS** (**18 / 18 suites, 169 / 169 tests**) |
| Phase 8 Mobile Tests | `mobile/src/__tests__/forecastsScreens.test.tsx` | **PASS** (4 / 4 tests: loading, error + retry, honest insufficient-data state, chart + observed-vs-predicted legend + 95% uncertainty band + mandatory disclaimer + horizon selection) |

## 3. Supabase Database & Security Advisors

- Applied migrations: `salone_pricewatch_core_schema_phases_2_to_7` (13 tables) + `salone_pricewatch_phase_8_forecasting_tables` (4 Phase 8 tables).
- Security Advisors (`get_advisors(type="security")`): **0 warnings / 0 lints**.
