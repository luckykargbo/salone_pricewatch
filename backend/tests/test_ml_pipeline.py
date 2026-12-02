"""Unit and integration tests for the Phase 8 Data Science & ML forecasting pipeline.

Covers:
1. Dataset extraction & cleaning
2. Duplicate detection
3. Missing/invalid value handling
4. Unit consistency validation
5. Commodity specification validation
6. Verification-status filtering & non-market record exclusion
7. Chronological ordering
8. Feature engineering
9. Data leakage prevention
10. Chronological train/validation split
11. Baseline forecasting (Naive, Moving Average)
12. Statistical forecasting (Simple Exponential Smoothing)
13. Machine learning forecasting (Random Forest, Gradient Boosting)
14. MAE, RMSE, safe MAPE (including zero actuals), sMAPE
15. Prediction interval validation
16. Insufficient-data detection
17. Exploratory Data Analysis summary
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import numpy as np
import pytest

from app.ml.data_prep import prepare_forecast_dataset
from app.ml.eda import run_exploratory_analysis
from app.ml.features import FEATURE_COLUMNS, build_time_series_features
from app.ml.models import (
    compute_regression_metrics,
    evaluate_data_sufficiency,
    evaluate_models_chronologically,
    generate_commodity_forecast,
)


def _synthetic_verified_series(
    n_points: int = 24,
    *,
    commodity_id: str = "imported-rice-50kg",
    step_days: int = 7,
    base_price: float = 950.0,
    slope: float = 4.0,
    noise_amp: float = 8.0,
) -> list[dict]:
    """Generate a deterministic synthetic test-only price series for algorithmic unit testing."""
    start = datetime(2025, 1, 5, tzinfo=timezone.utc)
    rows: list[dict] = []
    for i in range(n_points):
        dt = start + timedelta(days=i * step_days)
        oscillation = noise_amp * np.sin(i * 0.7)
        rows.append(
            {
                "commodity_id": commodity_id,
                "commodity_name": "Imported Rice (50kg)",
                "specification": "50kg bag",
                "unit": "50kg bag",
                "currency_code": "SLE",
                "price": round(base_price + i * slope + float(oscillation), 2),
                "market_id": "mkt-freetown-central",
                "market_name": "Freetown Central Market",
                "district_id": "western-area-urban",
                "district_name": "Western Area Urban",
                "observation_date": dt.isoformat(),
                "source": "Ministry of Trade Field Enumerator",
                "verification_status": "VERIFIED",
                "record_type": "market_observation",
            }
        )
    return rows


def test_data_preparation_filters_duplicates_invalid_unverified_and_non_market():
    base_rows = _synthetic_verified_series(12)
    # Shuffle order intentionally to verify chronological sorting
    raw = list(reversed(base_rows))
    # Add duplicate
    raw.append(dict(base_rows[0]))
    # Add invalid prices (negative, zero, NaN, missing)
    raw.append({**base_rows[1], "price": -50.0})
    raw.append({**base_rows[1], "price": 0})
    raw.append({**base_rows[1], "price": "not-a-number"})
    # Add invalid date
    raw.append({**base_rows[2], "observation_date": "invalid-date"})
    # Add unverified observation
    raw.append({**base_rows[3], "verification_status": "UNVERIFIED", "price": 999.0})
    # Add non-market records (official announcement & prior forecast)
    raw.append({**base_rows[4], "record_type": "official_announcement", "price": 900.0})
    raw.append({**base_rows[4], "record_type": "forecast", "price": 910.0})
    # Add incompatible unit and specification
    raw.append({**base_rows[5], "unit": "1kg", "price": 22.0})
    raw.append({**base_rows[5], "specification": "25kg bag", "price": 490.0})
    # Add unrelated commodity
    raw.append({**base_rows[6], "commodity_id": "fuel-petrol-1l", "price": 30.0})

    df, report = prepare_forecast_dataset(
        raw,
        commodity_id="imported-rice-50kg",
        reference_unit="50kg bag",
        reference_specification="50kg bag",
        verified_only=True,
    )

    assert report.cleaned_count == 12
    assert report.excluded_duplicates == 1
    assert report.excluded_invalid_price == 3
    assert report.excluded_invalid_date == 1
    assert report.excluded_unverified == 1
    assert report.excluded_non_market_record == 2
    assert report.excluded_incompatible_unit_or_spec == 2
    assert df["observation_date"].is_monotonic_increasing


def test_eda_summary_computes_expected_statistics():
    raw = _synthetic_verified_series(15)
    df, _ = prepare_forecast_dataset(raw, commodity_id="imported-rice-50kg")
    eda = run_exploratory_analysis(df)

    assert eda["observation_count"] == 15
    assert eda["unique_markets"] == 1
    assert eda["unique_districts"] == 1
    assert eda["mean"] is not None and eda["min"] is not None and eda["max"] is not None
    assert eda["min"] <= eda["mean"] <= eda["max"]
    assert eda["avg_days_between_observations"] == 7.0


def test_feature_engineering_has_no_data_leakage():
    raw = _synthetic_verified_series(16)
    df, _ = prepare_forecast_dataset(raw, commodity_id="imported-rice-50kg")
    feats_original = build_time_series_features(df)

    # Perturb the future price at index 10 and verify features for rows 0..10 are completely unchanged
    df_perturbed = df.copy()
    df_perturbed.loc[10, "price"] = 99999.0
    feats_perturbed = build_time_series_features(df_perturbed)

    for col in FEATURE_COLUMNS:
        orig_slice = feats_original.loc[:10, col].to_numpy(dtype=float)
        pert_slice = feats_perturbed.loc[:10, col].to_numpy(dtype=float)
        np.testing.assert_allclose(orig_slice, pert_slice, equal_nan=True)


def test_regression_metrics_handle_zero_actuals_safely():
    actuals = np.array([0.0, 100.0, 200.0])
    preds = np.array([10.0, 110.0, 190.0])
    mae, rmse, mape, smape = compute_regression_metrics(actuals, preds)

    assert mae == pytest.approx(10.0, rel=1e-4)
    assert rmse == pytest.approx(10.0, rel=1e-4)
    # Zero actual is safely skipped in MAPE -> mean(10/100, 10/200)*100 = 7.5%
    assert mape == pytest.approx(7.5, rel=1e-4)
    assert smape is not None and smape > 0

    all_zero_mae, _, all_zero_mape, _ = compute_regression_metrics(
        np.array([0.0, 0.0]), np.array([1.0, 2.0])
    )
    assert all_zero_mae == pytest.approx(1.5, rel=1e-4)
    assert all_zero_mape is None


def test_insufficient_data_detection():
    raw_short = _synthetic_verified_series(5)
    df, report = prepare_forecast_dataset(raw_short, commodity_id="imported-rice-50kg")
    sufficiency = evaluate_data_sufficiency("imported-rice-50kg", report)

    assert sufficiency.status == "INSUFFICIENT_HISTORICAL_DATA"
    assert sufficiency.valid_observation_count == 5

    response, evaluated = generate_commodity_forecast(
        df,
        report,
        commodity_id="imported-rice-50kg",
        commodity_name="Imported Rice (50kg)",
        horizon_days=7,
    )
    assert response.availability_status == "INSUFFICIENT_HISTORICAL_DATA"
    assert response.forecast_points == []
    assert evaluated == []


def test_model_evaluation_and_forecast_generation_with_intervals():
    raw = _synthetic_verified_series(28, slope=3.5, noise_amp=12.0)
    df, report = prepare_forecast_dataset(raw, commodity_id="imported-rice-50kg")
    feature_df = build_time_series_features(df)
    evaluated = evaluate_models_chronologically(feature_df)

    model_types = {m.model_type for m in evaluated}
    assert model_types == {
        "NAIVE",
        "MOVING_AVERAGE",
        "EXPONENTIAL_SMOOTHING",
        "RANDOM_FOREST",
        "GRADIENT_BOOSTING",
    }
    # Results must be sorted best-first by MAE
    maes = [m.mae for m in evaluated]
    assert maes == sorted(maes)

    response, _ = generate_commodity_forecast(
        df,
        report,
        commodity_id="imported-rice-50kg",
        commodity_name="Imported Rice (50kg)",
        horizon_days=14,
    )
    assert response.availability_status == "FORECAST_AVAILABLE"
    assert response.model is not None
    assert len(response.forecast_points) == 2  # 14-day horizon with 7-day steps
    assert response.uncertainty_available is True
    for pt in response.forecast_points:
        assert pt.predicted_price > 0
        assert pt.lower_bound is not None and pt.upper_bound is not None
        assert pt.lower_bound <= pt.predicted_price <= pt.upper_bound
