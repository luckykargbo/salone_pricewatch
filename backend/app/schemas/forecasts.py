"""Pydantic v2 schemas for Salone PriceWatch Phase 8 Forecasting API."""
from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field

ForecastAvailabilityStatus = Literal[
    "FORECAST_AVAILABLE",
    "INSUFFICIENT_HISTORICAL_DATA",
    "DATA_QUALITY_ISSUE",
    "MODEL_PERFORMANCE_INADEQUATE",
    "TEMPORARILY_UNAVAILABLE",
]

ModelType = Literal[
    "NAIVE",
    "SEASONAL_NAIVE",
    "MOVING_AVERAGE",
    "EXPONENTIAL_SMOOTHING",
    "RANDOM_FOREST",
    "GRADIENT_BOOSTING",
]


class HistoricalPointSchema(BaseModel):
    date: str
    price: float
    currency: str = "SLE"
    unit: str
    market_name: Optional[str] = None
    verification_status: Literal["VERIFIED", "UNVERIFIED"] = "VERIFIED"


class ForecastPointSchema(BaseModel):
    target_date: str
    predicted_price: float = Field(..., gt=0)
    lower_bound: Optional[float] = None
    upper_bound: Optional[float] = None
    currency: str = "SLE"
    unit: str


class ModelEvaluationMetricsSchema(BaseModel):
    mae: Optional[float] = None
    rmse: Optional[float] = None
    mape: Optional[float] = None
    smape: Optional[float] = None
    validation_sample_size: int = 0


class ForecastModelMetadataSchema(BaseModel):
    model_id: str
    model_name: str
    model_type: ModelType
    version: str
    training_period_start: Optional[str] = None
    training_period_end: Optional[str] = None
    training_dataset_size: int = 0
    metrics: ModelEvaluationMetricsSchema
    trained_at: str
    status: Literal["ACTIVE", "CANDIDATE", "ARCHIVED"] = "ACTIVE"


class DataSufficiencySchema(BaseModel):
    commodity_id: str
    market_id: Optional[str] = None
    district_id: Optional[str] = None
    status: ForecastAvailabilityStatus
    valid_observation_count: int
    coverage_days: int
    missing_ratio: float
    unit_consistent: bool
    specification_consistent: bool
    minimum_required_observations: int = 10
    minimum_required_days: int = 28
    reason: str


class ForecastResponseSchema(BaseModel):
    forecast_id: Optional[str] = None
    commodity_id: str
    commodity_name: str
    market_id: Optional[str] = None
    market_name: Optional[str] = None
    district_id: Optional[str] = None
    district_name: Optional[str] = None
    granularity: Literal["commodity", "market", "district"]
    horizon_days: Literal[7, 14, 30]
    availability_status: ForecastAvailabilityStatus
    availability_reason: str
    currency: str = "SLE"
    measurement_unit: str
    latest_observed_price: Optional[float] = None
    latest_observed_date: Optional[str] = None
    forecast_generated_at: Optional[str] = None
    historical_points: list[HistoricalPointSchema] = Field(default_factory=list)
    forecast_points: list[ForecastPointSchema] = Field(default_factory=list)
    model: Optional[ForecastModelMetadataSchema] = None
    uncertainty_available: bool = False
    uncertainty_note: str = (
        "Uncertainty estimates are unavailable when historical residual data is insufficient."
    )
    data_coverage_summary: str
    disclaimer: str = (
        "These figures are statistical estimates based on available historical observations. "
        "They are not guaranteed future prices or official government price decisions."
    )


class ForecastCoverageResponseSchema(BaseModel):
    total_commodities_checked: int
    commodities_with_forecasts: int
    commodities_insufficient_data: int
    districts_with_forecasts: int
    total_national_districts: int = 16
    generated_at: str
    note: str
