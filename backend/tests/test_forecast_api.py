"""API tests for the Salone PriceWatch Phase 8 Forecasting endpoints.

Covers:
1. Health endpoint
2. GET /api/v1/forecasts
3. GET /api/v1/forecasts/commodity/{commodity_id} (valid + invalid 404)
4. GET /api/v1/forecasts/market/{market_id} (valid + invalid 400/404)
5. GET /api/v1/forecasts/district/{district_id} (valid + invalid 404)
6. GET /api/v1/forecasts/models/performance
7. GET /api/v1/forecasts/data-sufficiency
8. GET /api/v1/forecasts/coverage
9. GET /api/v1/forecasts/{forecast_id} (found + 404)
10. Forecast caching behavior in ForecastStore
11. Authorization guard on POST /api/v1/forecasts/admin/retrain
"""
from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app
from app.schemas.forecasts import ForecastResponseSchema
from app.services.forecast_store import forecast_store

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_list_forecasts_and_honest_empty_state():
    forecast_store.clear()
    res = client.get("/api/v1/forecasts")
    assert res.status_code == 200
    assert res.json() == []


def test_commodity_forecast_honest_insufficient_data_and_invalid_404():
    forecast_store.clear()
    res = client.get("/api/v1/forecasts/commodity/imported-white-rice-50kg?horizon_days=7")
    assert res.status_code == 200
    body = res.json()
    assert body["commodity_id"] == "imported-white-rice-50kg"
    assert body["availability_status"] == "INSUFFICIENT_HISTORICAL_DATA"
    assert body["forecast_points"] == []
    assert "not guaranteed" in body["disclaimer"].lower()

    bad = client.get("/api/v1/forecasts/commodity/nonexistent-item")
    assert bad.status_code == 404


def test_market_and_district_forecast_validation():
    res_district = client.get(
        "/api/v1/forecasts/district/western-area-urban?commodity_id=imported-white-rice-50kg&horizon_days=14"
    )
    assert res_district.status_code == 200, res_district.text
    assert res_district.json()["district_id"] == "western-area-urban"
    assert res_district.json()["granularity"] == "district"

    bad_district = client.get(
        "/api/v1/forecasts/district/unknown-district?commodity_id=imported-white-rice-50kg"
    )
    assert bad_district.status_code == 404

    res_market = client.get(
        "/api/v1/forecasts/market/freetown-central?commodity_id=imported-white-rice-50kg&horizon_days=30"
    )
    assert res_market.status_code == 200, res_market.text
    assert res_market.json()["granularity"] == "market"

    bad_market = client.get(
        "/api/v1/forecasts/market/%20%20?commodity_id=imported-white-rice-50kg"
    )
    assert bad_market.status_code == 400


def test_metadata_sufficiency_and_coverage_endpoints():
    forecast_store.clear()
    models_res = client.get("/api/v1/forecasts/models/performance")
    assert models_res.status_code == 200
    assert isinstance(models_res.json(), list)

    suff_res = client.get("/api/v1/forecasts/data-sufficiency")
    assert suff_res.status_code == 200
    suff_list = suff_res.json()
    assert len(suff_list) >= 1
    assert all(item["status"] == "INSUFFICIENT_HISTORICAL_DATA" for item in suff_list)

    cov_res = client.get("/api/v1/forecasts/coverage")
    assert cov_res.status_code == 200
    cov = cov_res.json()
    assert cov["total_commodities_checked"] >= 1
    assert cov["commodities_with_forecasts"] == 0
    assert cov["commodities_insufficient_data"] == cov["total_commodities_checked"]


def test_forecast_by_id_found_and_not_found():
    forecast_store.clear()
    missing = client.get("/api/v1/forecasts/does-not-exist-id")
    assert missing.status_code == 404

    stored = ForecastResponseSchema(
        forecast_id="fc-test-001",
        commodity_id="imported-white-rice-50kg",
        commodity_name="Imported White Rice (50kg Bag)",
        granularity="commodity",
        horizon_days=7,
        availability_status="INSUFFICIENT_HISTORICAL_DATA",
        availability_reason="Test stored record",
        measurement_unit="50 kg bag",
        data_coverage_summary="0 verified observations",
    )
    forecast_store.put_forecast(stored)

    found = client.get("/api/v1/forecasts/fc-test-001")
    assert found.status_code == 200
    assert found.json()["forecast_id"] == "fc-test-001"


def test_forecast_store_caches_results():
    forecast_store.clear()
    stored = ForecastResponseSchema(
        forecast_id="fc-cache-001",
        commodity_id="imported-white-rice-50kg",
        commodity_name="Imported White Rice (50kg Bag)",
        granularity="commodity",
        horizon_days=7,
        availability_status="INSUFFICIENT_HISTORICAL_DATA",
        availability_reason="Cached record",
        measurement_unit="50 kg bag",
        data_coverage_summary="0 verified observations",
    )
    forecast_store.put_forecast(stored)
    first = forecast_store.get_for_commodity("imported-white-rice-50kg", horizon_days=7)
    second = forecast_store.get_for_commodity("imported-white-rice-50kg", horizon_days=7)
    assert first is stored
    assert second is stored


def test_retrain_endpoint_requires_authorization():
    no_auth = client.post("/api/v1/forecasts/admin/retrain")
    assert no_auth.status_code == 401

    with_bearer = client.post(
        "/api/v1/forecasts/admin/retrain",
        headers={"Authorization": "Bearer citizen-token"},
    )
    assert with_bearer.status_code == 403
