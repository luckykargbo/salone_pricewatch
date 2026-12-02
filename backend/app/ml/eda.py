"""Exploratory Data Analysis (EDA) pipeline for Salone PriceWatch."""
from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd


def run_exploratory_analysis(df: pd.DataFrame) -> dict[str, Any]:
    """Compute descriptive statistics and coverage summaries strictly from actual records."""
    if df.empty:
        return {
            "observation_count": 0,
            "mean": None,
            "median": None,
            "min": None,
            "max": None,
            "std": None,
            "coefficient_of_variation": None,
            "unique_markets": 0,
            "unique_districts": 0,
            "coverage_days": 0,
            "avg_days_between_observations": None,
            "market_summary": [],
            "district_summary": [],
        }

    prices = df["price"].astype(float)
    mean_val = float(prices.mean())
    std_val = float(prices.std(ddof=1)) if len(prices) > 1 else 0.0
    cv = round((std_val / mean_val) * 100.0, 2) if mean_val > 0 else None

    dates = pd.to_datetime(df["observation_date"], utc=True).sort_values()
    coverage_days = int((dates.iloc[-1] - dates.iloc[0]).days)
    diffs = dates.diff().dt.total_seconds().dropna() / 86400.0
    avg_gap = round(float(diffs.mean()), 2) if len(diffs) > 0 else None

    market_summary = [
        {
            "market_id": str(market_id),
            "market_name": str(group["market_name"].iloc[-1]),
            "district_name": str(group["district_name"].iloc[-1]),
            "observation_count": int(len(group)),
            "mean_price": round(float(group["price"].mean()), 2),
            "latest_price": round(float(group["price"].iloc[-1]), 2),
        }
        for market_id, group in df.groupby("market_id")
    ]

    district_summary = [
        {
            "district_id": str(district_id),
            "district_name": str(group["district_name"].iloc[-1]),
            "market_count": int(group["market_id"].nunique()),
            "observation_count": int(len(group)),
            "mean_price": round(float(group["price"].mean()), 2),
        }
        for district_id, group in df.groupby("district_id")
    ]

    return {
        "observation_count": int(len(df)),
        "mean": round(mean_val, 2),
        "median": round(float(np.median(prices)), 2),
        "min": round(float(prices.min()), 2),
        "max": round(float(prices.max()), 2),
        "std": round(std_val, 2),
        "coefficient_of_variation": cv,
        "unique_markets": int(df["market_id"].nunique()),
        "unique_districts": int(df["district_id"].nunique()),
        "coverage_days": coverage_days,
        "avg_days_between_observations": avg_gap,
        "market_summary": market_summary,
        "district_summary": district_summary,
    }
