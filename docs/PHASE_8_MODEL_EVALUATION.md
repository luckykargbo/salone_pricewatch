# Phase 8 — Model Evaluation Report

**Module:** `backend/app/ml/models.py` (`evaluate_models_chronologically`, `compute_regression_metrics`)

---

## 1. Candidate Models Evaluated

Every eligible commodity time series is benchmarked across **five** models spanning three families:

1. **Naive Baseline (`NAIVE`):** Predicts the last observed price (`lag_1`).
2. **Moving Average Baseline (`MOVING_AVERAGE`):** Predicts the 3-period rolling mean (`rolling_mean_3`).
3. **Statistical (`EXPONENTIAL_SMOOTHING`):** Walk-forward Simple Exponential Smoothing (`alpha = 0.4`).
4. **Machine Learning (`RANDOM_FOREST`):** `RandomForestRegressor(n_estimators=50, max_depth=4, random_state=42)`.
5. **Machine Learning (`GRADIENT_BOOSTING`):** `GradientBoostingRegressor(n_estimators=40, max_depth=3, learning_rate=0.08, random_state=42)`.

## 2. Chronological Validation Protocol

- **No random shuffling:** Data is split strictly chronologically (`70%` earliest training observations, `30%` latest validation holdout).
- **Simple baselines can win:** Models are ranked ascending by validation `(MAE, RMSE)`. If Naive or Moving Average outperforms Random Forest or Gradient Boosting on short or noisy series, the simpler model is selected automatically.
- **Error metrics:** MAE, RMSE, zero-safe MAPE (skips actuals `|y| <= 1e-6`, returns `None` if all actuals are zero), and sMAPE.
- **Quality gate:** If the winning model's `sMAPE > 45%`, the system suppresses the forecast with `MODEL_PERFORMANCE_INADEQUATE`.

## 3. Production vs Unit-Test Evaluation Status

- **Live production evaluation:** Pending ingestion of verified Sierra Leone historical market observations (currently `0` live rows).
- **Algorithmic unit-test evaluation:** Verified on deterministic synthetic test series (`n = 28`) in `backend/tests/test_ml_pipeline.py::test_model_evaluation_and_forecast_generation_with_intervals`, confirming all 5 models execute, sort cleanly by MAE, and generate valid 95% empirical prediction intervals (`lower_bound <= predicted_price <= upper_bound`).
