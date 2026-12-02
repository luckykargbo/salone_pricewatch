"""Salone PriceWatch FastAPI Backend — Phase 8 Forecasting API.

Strictly separates prediction serving from model training.
Mobile clients have read-only access to pre-generated forecasts; administrative
training triggers require server-side authorization.
"""
from __future__ import annotations

from typing import Literal, cast

from fastapi import FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware

from app.schemas.citizen_services import (
    ComplaintCategorySchema,
    ComplaintCreate,
    ComplaintInternalNoteCreate,
    ComplaintPublicDetailResponse,
    ComplaintStatusUpdateRequest,
    ComplaintSubmissionResponse,
    ComplaintTrackRequest,
    PriceReportCreate,
    PriceReportResponse,
)
from app.schemas.forecasts import (
    DataSufficiencySchema,
    ForecastCoverageResponseSchema,
    ForecastModelMetadataSchema,
    ForecastResponseSchema,
)
from app.services.citizen_services_store import (
    CATEGORY_BY_ID,
    COMPLAINT_CATEGORIES,
    citizen_services_store,
)
from app.services.forecast_store import KNOWN_COMMODITIES, KNOWN_DISTRICTS, forecast_store

app = FastAPI(
    title="Salone PriceWatch API",
    version="1.2.0",
    description="National Essential Commodity Price Monitoring, Forecasting & Citizen Services API for Sierra Leone.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "salone-pricewatch-api"}


@app.get("/api/v1/forecasts", response_model=list[ForecastResponseSchema])
def list_forecasts(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[ForecastResponseSchema]:
    return forecast_store.list_forecasts(limit=limit, offset=offset)


@app.get("/api/v1/forecasts/models/performance", response_model=list[ForecastModelMetadataSchema])
def get_model_performance() -> list[ForecastModelMetadataSchema]:
    return forecast_store.list_models()


@app.get("/api/v1/forecasts/data-sufficiency", response_model=list[DataSufficiencySchema])
def get_data_sufficiency() -> list[DataSufficiencySchema]:
    return forecast_store.list_sufficiency()


@app.get("/api/v1/forecasts/coverage", response_model=ForecastCoverageResponseSchema)
def get_forecast_coverage() -> ForecastCoverageResponseSchema:
    return forecast_store.get_coverage()


def _validate_horizon(horizon_days: int) -> Literal[7, 14, 30]:
    if horizon_days not in (7, 14, 30):
        raise HTTPException(status_code=422, detail="horizon_days must be 7, 14, or 30.")
    return cast(Literal[7, 14, 30], horizon_days)


@app.get("/api/v1/forecasts/commodity/{commodity_id}", response_model=ForecastResponseSchema)
def get_commodity_forecast(
    commodity_id: str,
    horizon_days: int = Query(default=7),
) -> ForecastResponseSchema:
    if commodity_id not in KNOWN_COMMODITIES:
        raise HTTPException(status_code=404, detail="Unknown commodity identifier.")
    return forecast_store.get_for_commodity(
        commodity_id, horizon_days=_validate_horizon(horizon_days)
    )


@app.get("/api/v1/forecasts/market/{market_id}", response_model=ForecastResponseSchema)
def get_market_forecast(
    market_id: str,
    commodity_id: str = Query(...),
    horizon_days: int = Query(default=7),
) -> ForecastResponseSchema:
    if not market_id.strip() or len(market_id) > 80:
        raise HTTPException(status_code=400, detail="Invalid market identifier.")
    if commodity_id not in KNOWN_COMMODITIES:
        raise HTTPException(status_code=404, detail="Unknown commodity identifier.")
    return forecast_store.get_for_commodity(
        commodity_id, horizon_days=_validate_horizon(horizon_days), market_id=market_id
    )


@app.get("/api/v1/forecasts/district/{district_id}", response_model=ForecastResponseSchema)
def get_district_forecast(
    district_id: str,
    commodity_id: str = Query(...),
    horizon_days: int = Query(default=7),
) -> ForecastResponseSchema:
    if district_id not in KNOWN_DISTRICTS:
        raise HTTPException(status_code=404, detail="Unknown Sierra Leone district identifier.")
    if commodity_id not in KNOWN_COMMODITIES:
        raise HTTPException(status_code=404, detail="Unknown commodity identifier.")
    return forecast_store.get_for_commodity(
        commodity_id, horizon_days=_validate_horizon(horizon_days), district_id=district_id
    )


@app.get("/api/v1/forecasts/{forecast_id}", response_model=ForecastResponseSchema)
def get_forecast_by_id(forecast_id: str) -> ForecastResponseSchema:
    found = forecast_store.get_by_id(forecast_id)
    if not found:
        raise HTTPException(status_code=404, detail="Forecast record not found.")
    return found


@app.post("/api/v1/forecasts/admin/retrain")
def trigger_retrain(authorization: str | None = Header(default=None)) -> dict[str, str]:
    """Protected endpoint — mobile citizens can never trigger or modify authoritative forecasts."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authorized backend token required.")
    raise HTTPException(
        status_code=403,
        detail="Forecast retraining is restricted to authorized server-side jobs.",
    )


def _extract_authenticated_user(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Sign in required for this action.")
    token = authorization.removeprefix("Bearer ").strip()
    if len(token) < 6:
        raise HTTPException(status_code=401, detail="Invalid or expired session token.")
    return token


# --- Phase 12: Citizen Price Reporting Endpoints ---


@app.post("/api/v1/reports", response_model=PriceReportResponse, status_code=201)
def submit_price_report(
    payload: PriceReportCreate,
    authorization: str | None = Header(default=None),
) -> PriceReportResponse:
    user_id = _extract_authenticated_user(authorization)
    if payload.district_id not in KNOWN_DISTRICTS:
        raise HTTPException(status_code=422, detail="Unknown Sierra Leone district identifier.")
    return citizen_services_store.create_price_report(user_id=user_id, payload=payload)


@app.get("/api/v1/reports/me", response_model=list[PriceReportResponse])
def list_my_price_reports(
    authorization: str | None = Header(default=None),
) -> list[PriceReportResponse]:
    user_id = _extract_authenticated_user(authorization)
    return citizen_services_store.list_reports_for_user(user_id)


@app.get("/api/v1/reports/{report_id}", response_model=PriceReportResponse)
def get_my_price_report(
    report_id: str,
    authorization: str | None = Header(default=None),
) -> PriceReportResponse:
    user_id = _extract_authenticated_user(authorization)
    report = citizen_services_store.get_report_for_user(report_id, user_id)
    if not report:
        raise HTTPException(status_code=404, detail="Price report not found.")
    return report


@app.post("/api/v1/reports/{report_id}/withdraw", response_model=PriceReportResponse)
def withdraw_my_price_report(
    report_id: str,
    authorization: str | None = Header(default=None),
) -> PriceReportResponse:
    user_id = _extract_authenticated_user(authorization)
    updated = citizen_services_store.withdraw_report(report_id, user_id)
    if not updated:
        raise HTTPException(status_code=404, detail="Price report not found.")
    return updated


@app.post("/api/v1/reports/{report_id}/review")
def review_price_report(
    report_id: str,
    authorization: str | None = Header(default=None),
) -> dict[str, str]:
    """Strictly protected — citizens can NEVER self-approve market price reports."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authorized verifier credentials required.")
    raise HTTPException(
        status_code=403,
        detail="Approving or rejecting citizen price reports requires authorized verifier privileges.",
    )


# --- Phase 12: Public Citizen Complaint Endpoints ---


@app.get("/api/v1/complaints/categories", response_model=list[ComplaintCategorySchema])
def list_complaint_categories() -> list[ComplaintCategorySchema]:
    return list(COMPLAINT_CATEGORIES)


@app.post("/api/v1/complaints", response_model=ComplaintSubmissionResponse, status_code=201)
def submit_public_complaint(
    payload: ComplaintCreate,
    request: Request,
    authorization: str | None = Header(default=None),
) -> ComplaintSubmissionResponse:
    client_host = request.client.host if request.client else "unknown"
    if not citizen_services_store.check_rate_limit(f"complaint:{client_host}"):
        raise HTTPException(
            status_code=429,
            detail="Too many complaint submissions in a short period. Please wait and try again.",
        )
    if payload.category_id not in CATEGORY_BY_ID:
        raise HTTPException(status_code=422, detail="Unknown complaint category identifier.")
    if payload.district_id not in KNOWN_DISTRICTS:
        raise HTTPException(status_code=422, detail="Unknown Sierra Leone district identifier.")

    user_id: str | None = None
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
        if len(token) >= 6:
            user_id = token

    return citizen_services_store.create_complaint(payload, user_id=user_id)


@app.get("/api/v1/complaints/me", response_model=list[ComplaintPublicDetailResponse])
def list_my_complaints(
    authorization: str | None = Header(default=None),
) -> list[ComplaintPublicDetailResponse]:
    user_id = _extract_authenticated_user(authorization)
    return citizen_services_store.list_complaints_for_user(user_id)


@app.post("/api/v1/complaints/track", response_model=ComplaintPublicDetailResponse)
def track_guest_complaint(payload: ComplaintTrackRequest) -> ComplaintPublicDetailResponse:
    found = citizen_services_store.track_complaint_securely(
        payload.reference_code, payload.tracking_token
    )
    if not found:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found or tracking code is invalid.",
        )
    return found


@app.get("/api/v1/complaints/{complaint_id}", response_model=ComplaintPublicDetailResponse)
def get_my_complaint(
    complaint_id: str,
    authorization: str | None = Header(default=None),
) -> ComplaintPublicDetailResponse:
    user_id = _extract_authenticated_user(authorization)
    found = citizen_services_store.get_complaint_for_user(complaint_id, user_id)
    if not found:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return found


@app.post("/api/v1/complaints/{complaint_id}/status")
def update_complaint_status(
    complaint_id: str,
    payload: ComplaintStatusUpdateRequest,
    authorization: str | None = Header(default=None),
) -> dict[str, str]:
    """Strictly protected — ordinary citizens can NEVER alter complaint status."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authorized reviewer credentials required.")
    raise HTTPException(
        status_code=403,
        detail="Updating complaint status requires authorized reviewer privileges.",
    )


@app.post("/api/v1/complaints/{complaint_id}/internal-notes")
def add_complaint_internal_note(
    complaint_id: str,
    payload: ComplaintInternalNoteCreate,
    authorization: str | None = Header(default=None),
) -> dict[str, str]:
    """Strictly protected — internal notes are restricted to authorized reviewers."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authorized reviewer credentials required.")
    raise HTTPException(
        status_code=403,
        detail="Adding internal reviewer notes requires authorized reviewer privileges.",
    )
