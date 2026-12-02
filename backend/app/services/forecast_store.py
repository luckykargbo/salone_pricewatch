"""TTL-cached forecast store for serving pre-generated forecasts without training on API requests."""
from __future__ import annotations

from datetime import datetime, timezone
import time
from typing import Literal

from app.schemas.forecasts import (
    DataSufficiencySchema,
    ForecastCoverageResponseSchema,
    ForecastModelMetadataSchema,
    ForecastResponseSchema,
)

KNOWN_COMMODITIES: dict[str, tuple[str, str]] = {
    "local-parboiled-rice": ("Local Parboiled Rice", "1 kg"),
    "imported-white-rice-50kg": ("Imported White Rice (50kg Bag)", "50 kg bag"),
    "garri": ("Garri", "1 kg"),
    "fresh-cassava": ("Fresh Cassava", "1 kg"),
    "groundnuts-shelled": ("Shelled Groundnuts", "1 kg"),
    "dry-maize": ("Dry Maize", "1 kg"),
    "wheat-flour": ("Wheat Flour", "1 kg"),
    "smoked-bonga-fish": ("Smoked Bonga Fish", "1 kg"),
    "beef-bone-in": ("Fresh Beef", "1 kg"),
    "onions": ("Onions", "1 kg"),
    "fresh-tomatoes": ("Fresh Tomatoes", "1 kg"),
    "palm-oil": ("Red Palm Oil", "1 litre"),
    "vegetable-cooking-oil": ("Vegetable Cooking Oil", "1 litre"),
    "refined-sugar": ("Refined Granulated Sugar", "1 kg"),
    "petrol-pms": ("Petrol (PMS)", "1 litre"),
    "diesel-ago": ("Diesel (AGO)", "1 litre"),
    "kerosene": ("Kerosene (DPK)", "1 litre"),
    "portland-cement-50kg": ("Portland Cement (50kg Bag)", "50 kg bag"),
    "iron-rods-12mm": ("Iron Rods (12mm)", "1 length"),
    "roofing-sheets": ("Corrugated Roofing Sheets", "1 sheet"),
    "laundry-bar-soap": ("Laundry Bar Soap", "1 bar (200g)"),
    "bath-soap": ("Bath Soap", "1 bar (100g)"),
    "engine-oil-1l": ("Motor Engine Oil (1L)", "1 litre"),
    "charcoal-bag": ("Cooking Charcoal", "1 standard bag"),
}

KNOWN_DISTRICTS: set[str] = {
    "kailahun",
    "kenema",
    "kono",
    "bombali",
    "falaba",
    "koinadugu",
    "tonkolili",
    "kambia",
    "karene",
    "port-loko",
    "bo",
    "bonthe",
    "moyamba",
    "pujehun",
    "western-area-rural",
    "western-area-urban",
}


class ForecastStore:
    """Serves pre-generated forecasts with TTL caching; never trains during HTTP requests."""

    def __init__(self, cache_ttl_seconds: int = 300) -> None:
        self._ttl = cache_ttl_seconds
        self._forecasts_by_id: dict[str, ForecastResponseSchema] = {}
        self._forecasts_by_key: dict[str, tuple[float, ForecastResponseSchema]] = {}
        self._models: list[ForecastModelMetadataSchema] = []
        self._sufficiency: dict[str, DataSufficiencySchema] = {}

    def clear(self) -> None:
        self._forecasts_by_id.clear()
        self._forecasts_by_key.clear()
        self._models.clear()
        self._sufficiency.clear()

    def put_forecast(self, forecast: ForecastResponseSchema) -> None:
        key = self._make_key(
            forecast.commodity_id,
            forecast.horizon_days,
            forecast.market_id,
            forecast.district_id,
        )
        self._forecasts_by_key[key] = (time.monotonic() + self._ttl, forecast)
        if forecast.forecast_id:
            self._forecasts_by_id[forecast.forecast_id] = forecast
        if forecast.model and all(m.model_id != forecast.model.model_id for m in self._models):
            self._models.append(forecast.model)

    def get_by_id(self, forecast_id: str) -> ForecastResponseSchema | None:
        return self._forecasts_by_id.get(forecast_id)

    def get_for_commodity(
        self,
        commodity_id: str,
        horizon_days: Literal[7, 14, 30] = 7,
        market_id: str | None = None,
        district_id: str | None = None,
    ) -> ForecastResponseSchema:
        key = self._make_key(commodity_id, horizon_days, market_id, district_id)
        cached = self._forecasts_by_key.get(key)
        if cached and cached[0] > time.monotonic():
            return cached[1]

        name, unit = KNOWN_COMMODITIES.get(commodity_id, (commodity_id, "unit"))
        granularity: Literal["commodity", "market", "district"] = (
            "market" if market_id else "district" if district_id else "commodity"
        )
        return ForecastResponseSchema(
            commodity_id=commodity_id,
            commodity_name=name,
            market_id=market_id,
            district_id=district_id,
            granularity=granularity,
            horizon_days=horizon_days,
            availability_status="INSUFFICIENT_HISTORICAL_DATA",
            availability_reason=(
                "No pre-trained forecast is available yet because verified historical market "
                "observations for this commodity/location have not met minimum training thresholds."
            ),
            measurement_unit=unit,
            data_coverage_summary="0 verified observations ingested for this forecast scope.",
        )

    def list_forecasts(self, limit: int = 20, offset: int = 0) -> list[ForecastResponseSchema]:
        items = list(self._forecasts_by_id.values())
        return items[offset : offset + limit]

    def list_models(self) -> list[ForecastModelMetadataSchema]:
        return list(self._models)

    def list_sufficiency(self) -> list[DataSufficiencySchema]:
        if self._sufficiency:
            return list(self._sufficiency.values())
        return [
            DataSufficiencySchema(
                commodity_id=cid,
                status="INSUFFICIENT_HISTORICAL_DATA",
                valid_observation_count=0,
                coverage_days=0,
                missing_ratio=1.0,
                unit_consistent=True,
                specification_consistent=True,
                reason="No verified historical observations ingested yet.",
            )
            for cid in KNOWN_COMMODITIES
        ]

    def get_coverage(self) -> ForecastCoverageResponseSchema:
        available_commodities = {
            f.commodity_id
            for f in self._forecasts_by_id.values()
            if f.availability_status == "FORECAST_AVAILABLE"
        }
        available_districts = {
            f.district_id
            for f in self._forecasts_by_id.values()
            if f.availability_status == "FORECAST_AVAILABLE" and f.district_id
        }
        total = len(KNOWN_COMMODITIES)
        return ForecastCoverageResponseSchema(
            total_commodities_checked=total,
            commodities_with_forecasts=len(available_commodities),
            commodities_insufficient_data=max(0, total - len(available_commodities)),
            districts_with_forecasts=len(available_districts),
            total_national_districts=len(KNOWN_DISTRICTS),
            generated_at=datetime.now(timezone.utc).isoformat(),
            note=(
                "Forecasts are generated strictly when verified historical market observations "
                "meet minimum count, chronological span, and validation error requirements."
            ),
        )

    @staticmethod
    def _make_key(
        commodity_id: str,
        horizon_days: int,
        market_id: str | None,
        district_id: str | None,
    ) -> str:
        return f"{commodity_id}:{horizon_days}:{market_id or '*'}:{district_id or '*'}"


forecast_store = ForecastStore()
