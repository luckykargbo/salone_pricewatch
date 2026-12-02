"""Leakage-free time-series feature engineering for Salone PriceWatch.

CRITICAL RULE: Every lagged and rolling feature is computed strictly from past observations
(`shift(1)` or greater) so future prices NEVER leak into historical training rows.
"""
from __future__ import annotations

import pandas as pd

FEATURE_COLUMNS: tuple[str, ...] = (
    "lag_1",
    "lag_2",
    "lag_3",
    "pct_change_1",
    "rolling_mean_3",
    "rolling_std_3",
    "month",
    "quarter",
    "day_of_week",
    "days_since_prev",
)


def build_time_series_features(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate by observation date (mean across same-day comparable observations) and
    compute strictly past-only features for supervised time-series forecasting.
    """
    if df.empty:
        return pd.DataFrame(columns=["observation_date", "price", *FEATURE_COLUMNS])

    daily = (
        df.assign(obs_day=pd.to_datetime(df["observation_date"], utc=True).dt.floor("D"))
        .groupby("obs_day", as_index=False)["price"]
        .mean()
        .rename(columns={"obs_day": "observation_date"})
        .sort_values("observation_date", ascending=True)
        .reset_index(drop=True)
    )

    past_prices = daily["price"].shift(1)

    daily["lag_1"] = past_prices
    daily["lag_2"] = daily["price"].shift(2)
    daily["lag_3"] = daily["price"].shift(3)

    # Strictly past percentage change: (price_{t-1} - price_{t-2}) / price_{t-2}
    prev_two = daily["price"].shift(2)
    daily["pct_change_1"] = ((past_prices - prev_two) / prev_two.replace(0, pd.NA)).fillna(0.0)

    # Strictly past rolling window statistics (computed on shifted series)
    daily["rolling_mean_3"] = past_prices.rolling(window=3, min_periods=1).mean()
    daily["rolling_std_3"] = past_prices.rolling(window=3, min_periods=2).std(ddof=0).fillna(0.0)

    daily["month"] = daily["observation_date"].dt.month.astype(float)
    daily["quarter"] = daily["observation_date"].dt.quarter.astype(float)
    daily["day_of_week"] = daily["observation_date"].dt.day_of_week.astype(float)
    daily["days_since_prev"] = (
        daily["observation_date"].diff().dt.total_seconds().div(86400.0).fillna(7.0)
    )

    return daily
