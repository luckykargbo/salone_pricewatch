"""Dataset preparation and strict cleaning pipeline for Salone PriceWatch forecasting.

Preserves original records untouched; returns a cleaned, chronologically ordered DataFrame
alongside an explicit audit of every excluded record.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Sequence

import pandas as pd

REQUIRED_FIELDS = ("commodity_id", "price", "unit", "specification", "observation_date")


@dataclass(frozen=True)
class DataCleaningReport:
    raw_count: int
    cleaned_count: int
    excluded_invalid_price: int
    excluded_duplicates: int
    excluded_unverified: int
    excluded_incompatible_unit_or_spec: int
    excluded_non_market_record: int
    excluded_invalid_date: int
    unit: str | None
    specification: str | None
    coverage_days: int
    missing_ratio: float


def _norm(value: Any) -> str:
    return " ".join(str(value or "").strip().lower().split())


def prepare_forecast_dataset(
    raw_records: Sequence[dict[str, Any]],
    *,
    commodity_id: str,
    reference_unit: str | None = None,
    reference_specification: str | None = None,
    verified_only: bool = True,
    currency: str = "SLE",
) -> tuple[pd.DataFrame, DataCleaningReport]:
    """Clean and validate observed market-price records for a single commodity.

    Strictly excludes:
    - Non-market records (official announcements, prior predictions)
    - Unverified observations (when verified_only=True)
    - Missing/non-positive prices or invalid dates
    - Incompatible units, specifications, or currencies
    - Duplicate (commodity_id, market_id, observation_date, price) rows
    """
    raw_count = len(raw_records)
    excluded_non_market = 0
    excluded_unverified = 0
    excluded_invalid_price = 0
    excluded_invalid_date = 0
    excluded_incompatible = 0
    excluded_duplicates = 0

    accepted: list[dict[str, Any]] = []
    target_unit = _norm(reference_unit) if reference_unit else None
    target_spec = _norm(reference_specification) if reference_specification else None
    target_currency = _norm(currency)

    for row in raw_records:
        if row.get("commodity_id") != commodity_id:
            continue

        record_type = _norm(row.get("record_type", "market_observation"))
        if record_type not in ("", "market_observation", "observed"):
            excluded_non_market += 1
            continue

        verification = str(row.get("verification_status", "")).upper()
        if verified_only and verification != "VERIFIED":
            excluded_unverified += 1
            continue

        try:
            price = float(row.get("price"))  # type: ignore[arg-type]
        except (TypeError, ValueError):
            excluded_invalid_price += 1
            continue
        if pd.isna(price) or price <= 0:
            excluded_invalid_price += 1
            continue

        obs_ts = pd.to_datetime(row.get("observation_date"), utc=True, errors="coerce")
        if pd.isna(obs_ts):
            excluded_invalid_date += 1
            continue

        row_unit = _norm(row.get("unit"))
        row_spec = _norm(row.get("specification"))
        row_currency = _norm(row.get("currency_code", "SLE"))
        if not row_unit or not row_spec or row_currency != target_currency:
            excluded_incompatible += 1
            continue

        if target_unit is None:
            target_unit = row_unit
        if target_spec is None:
            target_spec = row_spec

        if row_unit != target_unit or row_spec != target_spec:
            excluded_incompatible += 1
            continue

        accepted.append(
            {
                "commodity_id": commodity_id,
                "commodity_name": row.get("commodity_name", commodity_id),
                "specification": str(row.get("specification")),
                "unit": str(row.get("unit")),
                "currency_code": str(row.get("currency_code", "SLE")),
                "price": round(price, 2),
                "market_id": str(row.get("market_id", "unknown")),
                "market_name": str(row.get("market_name", "Unknown Market")),
                "district_id": str(row.get("district_id", "unknown")),
                "district_name": str(row.get("district_name", "Unknown District")),
                "observation_date": obs_ts,
                "source": str(row.get("source", "Unknown")),
                "verification_status": verification or "UNVERIFIED",
            }
        )

    if not accepted:
        empty_df = pd.DataFrame(
            columns=[
                "commodity_id",
                "commodity_name",
                "specification",
                "unit",
                "currency_code",
                "price",
                "market_id",
                "market_name",
                "district_id",
                "district_name",
                "observation_date",
                "source",
                "verification_status",
            ]
        )
        return empty_df, DataCleaningReport(
            raw_count=raw_count,
            cleaned_count=0,
            excluded_invalid_price=excluded_invalid_price,
            excluded_duplicates=0,
            excluded_unverified=excluded_unverified,
            excluded_incompatible_unit_or_spec=excluded_incompatible,
            excluded_non_market_record=excluded_non_market,
            excluded_invalid_date=excluded_invalid_date,
            unit=reference_unit,
            specification=reference_specification,
            coverage_days=0,
            missing_ratio=1.0,
        )

    df = pd.DataFrame(accepted)
    before_dedup = len(df)
    df = df.drop_duplicates(
        subset=["commodity_id", "market_id", "observation_date", "price"],
        keep="last",
    )
    excluded_duplicates = before_dedup - len(df)

    df = df.sort_values("observation_date", ascending=True).reset_index(drop=True)

    min_date = df["observation_date"].min()
    max_date = df["observation_date"].max()
    coverage_days = int((max_date - min_date).days)
    # Estimate weekly expected slots for missingness ratio
    expected_slots = max(1, (coverage_days // 7) + 1)
    unique_weeks = int(df["observation_date"].dt.strftime("%Y-%W").nunique())
    missing_ratio = round(max(0.0, 1.0 - min(1.0, unique_weeks / expected_slots)), 4)

    report = DataCleaningReport(
        raw_count=raw_count,
        cleaned_count=len(df),
        excluded_invalid_price=excluded_invalid_price,
        excluded_duplicates=excluded_duplicates,
        excluded_unverified=excluded_unverified,
        excluded_incompatible_unit_or_spec=excluded_incompatible,
        excluded_non_market_record=excluded_non_market,
        excluded_invalid_date=excluded_invalid_date,
        unit=str(df["unit"].iloc[0]),
        specification=str(df["specification"].iloc[0]),
        coverage_days=coverage_days,
        missing_ratio=missing_ratio,
    )
    return df, report
