"""Repeatable standalone CLI training & evaluation pipeline for Salone PriceWatch.

Run locally:
    cd backend
    .\.venv\Scripts\python.exe -m app.ml.train --input path/to/verified_observations.json
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from app.ml.data_prep import prepare_forecast_dataset
from app.ml.eda import run_exploratory_analysis
from app.ml.models import generate_commodity_forecast
from app.services.forecast_store import KNOWN_COMMODITIES


def run_training_pipeline(
    raw_records: list[dict[str, Any]],
    horizon_days: int = 7,
) -> dict[str, Any]:
    """Execute extraction -> validation -> cleaning -> EDA -> chronological training -> selection."""
    summaries: list[dict[str, Any]] = []
    valid_horizon = 7 if horizon_days not in (7, 14, 30) else horizon_days

    for commodity_id, (commodity_name, unit) in KNOWN_COMMODITIES.items():
        cleaned_df, cleaning_report = prepare_forecast_dataset(
            raw_records,
            commodity_id=commodity_id,
            reference_unit=unit,
            verified_only=True,
        )
        eda = run_exploratory_analysis(cleaned_df)
        forecast, evaluated = generate_commodity_forecast(
            cleaned_df,
            cleaning_report,
            commodity_id=commodity_id,
            commodity_name=commodity_name,
            horizon_days=valid_horizon,  # type: ignore[arg-type]
        )
        summaries.append(
            {
                "commodity_id": commodity_id,
                "availability_status": forecast.availability_status,
                "cleaned_count": cleaning_report.cleaned_count,
                "selected_model": forecast.model.model_name if forecast.model else None,
                "evaluated_models": [
                    {"model": e.model_name, "mae": e.mae, "rmse": e.rmse, "smape": e.smape}
                    for e in evaluated
                ],
                "eda": eda,
            }
        )

    return {"horizon_days": valid_horizon, "commodities": summaries}


def main() -> None:
    parser = argparse.ArgumentParser(description="Salone PriceWatch offline forecast training pipeline.")
    parser.add_argument("--input", type=str, required=False, help="Path to JSON observations file.")
    parser.add_argument("--horizon", type=int, default=7, choices=[7, 14, 30])
    args = parser.parse_args()

    records: list[dict[str, Any]] = []
    if args.input:
        path = Path(args.input)
        records = json.loads(path.read_text(encoding="utf-8"))

    output = run_training_pipeline(records, horizon_days=args.horizon)
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
