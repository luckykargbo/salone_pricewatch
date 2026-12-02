"""Forecasting models, chronological validation, model selection, and uncertainty estimation.

Evaluates:
- Baselines: Naive (last observed value), Moving Average (3-period)
- Statistical: Simple Exponential Smoothing (SES, alpha=0.4)
- Machine Learning: Random Forest Regressor, Gradient Boosting Regressor (scikit-learn)

A simple baseline is explicitly allowed to win if it achieves lower chronological validation MAE.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Literal
import math
import uuid

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor

from app.ml.data_prep import DataCleaningReport
from app.ml.features import FEATURE_COLUMNS, build_time_series_features
from app.schemas.forecasts import (
    DataSufficiencySchema,
    ForecastAvailabilityStatus,
    ForecastModelMetadataSchema,
    ForecastPointSchema,
    ForecastResponseSchema,
    HistoricalPointSchema,
    ModelEvaluationMetricsSchema,
    ModelType,
)

MIN_OBSERVATIONS = 10
MIN_COVERAGE_DAYS = 28
MAX_MISSING_RATIO = 0.40
MAX_ACCEPTABLE_SMAPE = 45.0


@dataclass(frozen=True)
class EvaluatedModelResult:
    model_type: ModelType
    model_name: str
    mae: float
    rmse: float
    mape: float | None
    smape: float | None
    validation_sample_size: int
    residuals: tuple[float, ...]


def compute_regression_metrics(
    actuals: np.ndarray,
    predictions: np.ndarray,
) -> tuple[float, float, float | None, float | None]:
    """Compute MAE, RMSE, safe MAPE (skips zero/near-zero actuals), and sMAPE."""
    errors = actuals - predictions
    mae = float(np.mean(np.abs(errors)))
    rmse = float(np.sqrt(np.mean(errors**2)))

    non_zero_mask = np.abs(actuals) > 1e-6
    if np.any(non_zero_mask):
        mape: float | None = float(
            np.mean(np.abs(errors[non_zero_mask] / actuals[non_zero_mask])) * 100.0
        )
    else:
        mape = None

    denom = np.abs(actuals) + np.abs(predictions)
    valid_smape = denom > 1e-6
    if np.any(valid_smape):
        smape: float | None = float(
            np.mean(2.0 * np.abs(errors[valid_smape]) / denom[valid_smape]) * 100.0
        )
    else:
        smape = None

    return (
        round(mae, 4),
        round(rmse, 4),
        round(mape, 4) if mape is not None else None,
        round(smape, 4) if smape is not None else None,
    )


def evaluate_data_sufficiency(
    commodity_id: str,
    cleaning_report: DataCleaningReport,
    *,
    market_id: str | None = None,
    district_id: str | None = None,
) -> DataSufficiencySchema:
    """Explicit forecast eligibility gate before training or forecasting."""
    if cleaning_report.cleaned_count < MIN_OBSERVATIONS:
        return DataSufficiencySchema(
            commodity_id=commodity_id,
            market_id=market_id,
            district_id=district_id,
            status="INSUFFICIENT_HISTORICAL_DATA",
            valid_observation_count=cleaning_report.cleaned_count,
            coverage_days=cleaning_report.coverage_days,
            missing_ratio=cleaning_report.missing_ratio,
            unit_consistent=cleaning_report.unit is not None,
            specification_consistent=cleaning_report.specification is not None,
            minimum_required_observations=MIN_OBSERVATIONS,
            minimum_required_days=MIN_COVERAGE_DAYS,
            reason=(
                f"Only {cleaning_report.cleaned_count} valid verified observation(s) available; "
                f"at least {MIN_OBSERVATIONS} observations are required for reliable forecasting."
            ),
        )

    if cleaning_report.coverage_days < MIN_COVERAGE_DAYS:
        return DataSufficiencySchema(
            commodity_id=commodity_id,
            market_id=market_id,
            district_id=district_id,
            status="INSUFFICIENT_HISTORICAL_DATA",
            valid_observation_count=cleaning_report.cleaned_count,
            coverage_days=cleaning_report.coverage_days,
            missing_ratio=cleaning_report.missing_ratio,
            unit_consistent=True,
            specification_consistent=True,
            minimum_required_observations=MIN_OBSERVATIONS,
            minimum_required_days=MIN_COVERAGE_DAYS,
            reason=(
                f"Historical span is {cleaning_report.coverage_days} days; "
                f"at least {MIN_COVERAGE_DAYS} days of chronological coverage are required."
            ),
        )

    if cleaning_report.missing_ratio > MAX_MISSING_RATIO:
        return DataSufficiencySchema(
            commodity_id=commodity_id,
            market_id=market_id,
            district_id=district_id,
            status="DATA_QUALITY_ISSUE",
            valid_observation_count=cleaning_report.cleaned_count,
            coverage_days=cleaning_report.coverage_days,
            missing_ratio=cleaning_report.missing_ratio,
            unit_consistent=True,
            specification_consistent=True,
            minimum_required_observations=MIN_OBSERVATIONS,
            minimum_required_days=MIN_COVERAGE_DAYS,
            reason=(
                f"Missing-observation ratio ({cleaning_report.missing_ratio:.0%}) exceeds "
                f"the maximum allowed threshold ({MAX_MISSING_RATIO:.0%})."
            ),
        )

    return DataSufficiencySchema(
        commodity_id=commodity_id,
        market_id=market_id,
        district_id=district_id,
        status="FORECAST_AVAILABLE",
        valid_observation_count=cleaning_report.cleaned_count,
        coverage_days=cleaning_report.coverage_days,
        missing_ratio=cleaning_report.missing_ratio,
        unit_consistent=True,
        specification_consistent=True,
        minimum_required_observations=MIN_OBSERVATIONS,
        minimum_required_days=MIN_COVERAGE_DAYS,
        reason="Dataset meets minimum observation count, chronological span, and quality rules.",
    )


def _ses_predict_next(series: np.ndarray, alpha: float = 0.4) -> float:
    level = float(series[0])
    for val in series[1:]:
        level = alpha * float(val) + (1.0 - alpha) * level
    return level


def evaluate_models_chronologically(feature_df: pd.DataFrame) -> list[EvaluatedModelResult]:
    """Chronological walk-forward validation (no random shuffling) across baseline,
    statistical, and ML models.
    """
    supervised = feature_df.dropna(subset=["lag_1", "lag_2", "lag_3"]).reset_index(drop=True)
    n = len(supervised)
    if n < 5:
        return []

    split_idx = max(3, int(n * 0.7))
    val_actuals = supervised["price"].iloc[split_idx:].to_numpy(dtype=float)
    all_prices = supervised["price"].to_numpy(dtype=float)

    results: list[EvaluatedModelResult] = []

    # 1. Naive baseline (last observed value)
    naive_preds = supervised["lag_1"].iloc[split_idx:].to_numpy(dtype=float)
    mae, rmse, mape, smape = compute_regression_metrics(val_actuals, naive_preds)
    results.append(
        EvaluatedModelResult(
            model_type="NAIVE",
            model_name="Last Observed Value (Naive Baseline)",
            mae=mae,
            rmse=rmse,
            mape=mape,
            smape=smape,
            validation_sample_size=len(val_actuals),
            residuals=tuple((val_actuals - naive_preds).tolist()),
        )
    )

    # 2. Moving Average baseline (3-period)
    ma_preds = supervised["rolling_mean_3"].iloc[split_idx:].to_numpy(dtype=float)
    mae, rmse, mape, smape = compute_regression_metrics(val_actuals, ma_preds)
    results.append(
        EvaluatedModelResult(
            model_type="MOVING_AVERAGE",
            model_name="3-Period Moving Average Baseline",
            mae=mae,
            rmse=rmse,
            mape=mape,
            smape=smape,
            validation_sample_size=len(val_actuals),
            residuals=tuple((val_actuals - ma_preds).tolist()),
        )
    )

    # 3. Statistical: Simple Exponential Smoothing (walk-forward)
    ses_preds = np.array(
        [_ses_predict_next(all_prices[:i]) for i in range(split_idx, n)],
        dtype=float,
    )
    mae, rmse, mape, smape = compute_regression_metrics(val_actuals, ses_preds)
    results.append(
        EvaluatedModelResult(
            model_type="EXPONENTIAL_SMOOTHING",
            model_name="Simple Exponential Smoothing (alpha=0.4)",
            mae=mae,
            rmse=rmse,
            mape=mape,
            smape=smape,
            validation_sample_size=len(val_actuals),
            residuals=tuple((val_actuals - ses_preds).tolist()),
        )
    )

    # 4 & 5. Machine Learning: Random Forest & Gradient Boosting (chronological train/val)
    X_train = supervised.loc[: split_idx - 1, list(FEATURE_COLUMNS)].to_numpy(dtype=float)
    y_train = supervised.loc[: split_idx - 1, "price"].to_numpy(dtype=float)
    X_val = supervised.loc[split_idx:, list(FEATURE_COLUMNS)].to_numpy(dtype=float)

    ml_candidates: list[tuple[ModelType, str, object]] = [
        (
            "RANDOM_FOREST",
            "Random Forest Regressor",
            RandomForestRegressor(n_estimators=50, max_depth=4, random_state=42),
        ),
        (
            "GRADIENT_BOOSTING",
            "Gradient Boosting Regressor",
            GradientBoostingRegressor(n_estimators=40, max_depth=3, learning_rate=0.08, random_state=42),
        ),
    ]

    for m_type, m_name, estimator in ml_candidates:
        estimator.fit(X_train, y_train)  # type: ignore[attr-defined]
        preds = np.asarray(estimator.predict(X_val), dtype=float)  # type: ignore[attr-defined]
        mae, rmse, mape, smape = compute_regression_metrics(val_actuals, preds)
        results.append(
            EvaluatedModelResult(
                model_type=m_type,
                model_name=m_name,
                mae=mae,
                rmse=rmse,
                mape=mape,
                smape=smape,
                validation_sample_size=len(val_actuals),
                residuals=tuple((val_actuals - preds).tolist()),
            )
        )

    results.sort(key=lambda r: (r.mae, r.rmse))
    return results


def generate_commodity_forecast(
    cleaned_df: pd.DataFrame,
    cleaning_report: DataCleaningReport,
    *,
    commodity_id: str,
    commodity_name: str,
    horizon_days: Literal[7, 14, 30] = 7,
    granularity: Literal["commodity", "market", "district"] = "commodity",
    market_id: str | None = None,
    market_name: str | None = None,
    district_id: str | None = None,
    district_name: str | None = None,
) -> tuple[ForecastResponseSchema, list[EvaluatedModelResult]]:
    """Run sufficiency check, chronological model evaluation, selection, and multi-step forecast."""
    sufficiency = evaluate_data_sufficiency(
        commodity_id,
        cleaning_report,
        market_id=market_id,
        district_id=district_id,
    )

    unit = cleaning_report.unit or "unit"
    historical_points = [
        HistoricalPointSchema(
            date=pd.Timestamp(row["observation_date"]).strftime("%Y-%m-%d"),
            price=round(float(row["price"]), 2),
            currency=str(row["currency_code"]),
            unit=str(row["unit"]),
            market_name=str(row["market_name"]),
            verification_status="VERIFIED" if row["verification_status"] == "VERIFIED" else "UNVERIFIED",
        )
        for _, row in cleaned_df.tail(30).iterrows()
    ]

    latest_price = round(float(cleaned_df["price"].iloc[-1]), 2) if not cleaned_df.empty else None
    latest_date = (
        pd.Timestamp(cleaned_df["observation_date"].iloc[-1]).strftime("%Y-%m-%d")
        if not cleaned_df.empty
        else None
    )
    coverage_summary = (
        f"{cleaning_report.cleaned_count} verified observations over "
        f"{cleaning_report.coverage_days} days across "
        f"{int(cleaned_df['market_id'].nunique()) if not cleaned_df.empty else 0} market(s)."
    )

    if sufficiency.status != "FORECAST_AVAILABLE":
        return (
            ForecastResponseSchema(
                commodity_id=commodity_id,
                commodity_name=commodity_name,
                market_id=market_id,
                market_name=market_name,
                district_id=district_id,
                district_name=district_name,
                granularity=granularity,
                horizon_days=horizon_days,
                availability_status=sufficiency.status,
                availability_reason=sufficiency.reason,
                measurement_unit=unit,
                latest_observed_price=latest_price,
                latest_observed_date=latest_date,
                historical_points=historical_points,
                forecast_points=[],
                data_coverage_summary=coverage_summary,
            ),
            [],
        )

    feature_df = build_time_series_features(cleaned_df)
    evaluated = evaluate_models_chronologically(feature_df)
    if not evaluated:
        return (
            ForecastResponseSchema(
                commodity_id=commodity_id,
                commodity_name=commodity_name,
                market_id=market_id,
                market_name=market_name,
                district_id=district_id,
                district_name=district_name,
                granularity=granularity,
                horizon_days=horizon_days,
                availability_status="INSUFFICIENT_HISTORICAL_DATA",
                availability_reason="Not enough distinct chronological dates for time-series validation.",
                measurement_unit=unit,
                latest_observed_price=latest_price,
                latest_observed_date=latest_date,
                historical_points=historical_points,
                forecast_points=[],
                data_coverage_summary=coverage_summary,
            ),
            [],
        )

    winner = evaluated[0]
    if winner.smape is not None and winner.smape > MAX_ACCEPTABLE_SMAPE:
        return (
            ForecastResponseSchema(
                commodity_id=commodity_id,
                commodity_name=commodity_name,
                market_id=market_id,
                market_name=market_name,
                district_id=district_id,
                district_name=district_name,
                granularity=granularity,
                horizon_days=horizon_days,
                availability_status="MODEL_PERFORMANCE_INADEQUATE",
                availability_reason=(
                    f"Best evaluated model ({winner.model_name}) exceeded error threshold "
                    f"(sMAPE {winner.smape:.1f}% > {MAX_ACCEPTABLE_SMAPE:.0f}%)."
                ),
                measurement_unit=unit,
                latest_observed_price=latest_price,
                latest_observed_date=latest_date,
                historical_points=historical_points,
                forecast_points=[],
                data_coverage_summary=coverage_summary,
            ),
            evaluated,
        )

    # Fit winning model on full series and generate step-ahead estimates
    series = feature_df["price"].to_numpy(dtype=float)
    last_date = pd.Timestamp(feature_df["observation_date"].iloc[-1])
    step_days = 7 if horizon_days >= 14 else 1
    num_steps = max(1, horizon_days // step_days)

    residual_std = (
        float(np.std(winner.residuals, ddof=1))
        if len(winner.residuals) >= 3
        else None
    )
    uncertainty_available = residual_std is not None and residual_std > 0

    ml_model = None
    if winner.model_type in ("RANDOM_FOREST", "GRADIENT_BOOSTING"):
        supervised = feature_df.dropna(subset=["lag_1", "lag_2", "lag_3"])
        X_full = supervised[list(FEATURE_COLUMNS)].to_numpy(dtype=float)
        y_full = supervised["price"].to_numpy(dtype=float)
        ml_model = (
            RandomForestRegressor(n_estimators=50, max_depth=4, random_state=42)
            if winner.model_type == "RANDOM_FOREST"
            else GradientBoostingRegressor(
                n_estimators=40, max_depth=3, learning_rate=0.08, random_state=42
            )
        )
        ml_model.fit(X_full, y_full)

    working_prices = list(series)
    forecast_points: list[ForecastPointSchema] = []

    for step in range(1, num_steps + 1):
        target_dt = last_date + timedelta(days=step * step_days)
        if winner.model_type == "NAIVE":
            pred = float(working_prices[-1])
        elif winner.model_type == "MOVING_AVERAGE":
            pred = float(np.mean(working_prices[-3:]))
        elif winner.model_type == "EXPONENTIAL_SMOOTHING":
            pred = _ses_predict_next(np.array(working_prices, dtype=float))
        else:
            lag1 = working_prices[-1]
            lag2 = working_prices[-2] if len(working_prices) >= 2 else lag1
            lag3 = working_prices[-3] if len(working_prices) >= 3 else lag2
            pct1 = (lag1 - lag2) / lag2 if lag2 > 0 else 0.0
            rmean = float(np.mean(working_prices[-3:]))
            rstd = float(np.std(working_prices[-3:], ddof=0))
            feats = np.array(
                [[
                    lag1,
                    lag2,
                    lag3,
                    pct1,
                    rmean,
                    rstd,
                    float(target_dt.month),
                    float((target_dt.month - 1) // 3 + 1),
                    float(target_dt.dayofweek),
                    float(step_days),
                ]],
                dtype=float,
            )
            pred = float(ml_model.predict(feats)[0])  # type: ignore[union-attr]

        pred = max(0.01, round(pred, 2))
        working_prices.append(pred)

        if uncertainty_available and residual_std is not None:
            margin = 1.96 * residual_std * math.sqrt(step)
            lower = max(0.01, round(pred - margin, 2))
            upper = round(pred + margin, 2)
        else:
            lower = None
            upper = None

        forecast_points.append(
            ForecastPointSchema(
                target_date=target_dt.strftime("%Y-%m-%d"),
                predicted_price=pred,
                lower_bound=lower,
                upper_bound=upper,
                currency="SLE",
                unit=unit,
            )
        )

    now_iso = datetime.now(timezone.utc).isoformat()
    model_meta = ForecastModelMetadataSchema(
        model_id=f"{winner.model_type.lower()}-v1",
        model_name=winner.model_name,
        model_type=winner.model_type,
        version="1.0.0",
        training_period_start=pd.Timestamp(feature_df["observation_date"].iloc[0]).strftime("%Y-%m-%d"),
        training_period_end=last_date.strftime("%Y-%m-%d"),
        training_dataset_size=len(feature_df),
        metrics=ModelEvaluationMetricsSchema(
            mae=winner.mae,
            rmse=winner.rmse,
            mape=winner.mape,
            smape=winner.smape,
            validation_sample_size=winner.validation_sample_size,
        ),
        trained_at=now_iso,
        status="ACTIVE",
    )

    return (
        ForecastResponseSchema(
            forecast_id=str(uuid.uuid4()),
            commodity_id=commodity_id,
            commodity_name=commodity_name,
            market_id=market_id,
            market_name=market_name,
            district_id=district_id,
            district_name=district_name,
            granularity=granularity,
            horizon_days=horizon_days,
            availability_status="FORECAST_AVAILABLE",
            availability_reason="Forecast generated from chronological validation of verified observations.",
            measurement_unit=unit,
            latest_observed_price=latest_price,
            latest_observed_date=latest_date,
            forecast_generated_at=now_iso,
            historical_points=historical_points,
            forecast_points=forecast_points,
            model=model_meta,
            uncertainty_available=uncertainty_available,
            uncertainty_note=(
                "Prediction intervals reflect historical validation residual spread (95% empirical band) "
                "and are not guaranteed minimum or maximum future prices."
                if uncertainty_available
                else "Reliable prediction intervals could not be calculated from the current validation sample."
            ),
            data_coverage_summary=coverage_summary,
        ),
        evaluated,
    )
