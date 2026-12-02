"""In-memory & rate-limited service layer for Phase 12 Citizen Price Reports and Public Complaints.

Enforces:
- Collision-resistant reference generation (SPW-RPT-YYYY-XXXXXX / SPW-CMP-YYYY-XXXXXX)
- Cryptographic SHA-256 guest tracking token hashing + constant-time verification
- Sliding-window rate limiting on public complaint submissions
- Strict isolation of registered-user records and internal reviewer notes
- Duplicate detection for citizen price reports
- Zero automatic promotion of citizen reports to verified market observations
"""
from __future__ import annotations

from collections import defaultdict, deque
from dataclasses import dataclass, field
from datetime import datetime, timezone
import hashlib
import hmac
import re
import secrets
import time
import uuid

from app.schemas.citizen_services import (
    ComplaintCategorySchema,
    ComplaintCreate,
    ComplaintPublicDetailResponse,
    ComplaintStatus,
    ComplaintStatusHistoryItem,
    ComplaintSubmissionResponse,
    PriceReportCreate,
    PriceReportResponse,
)

COMPLAINT_CATEGORIES: tuple[ComplaintCategorySchema, ...] = (
    ComplaintCategorySchema(
        id="excessive-price-increase",
        name="Excessive or Unexpected Commodity Price Increase",
        description="Report a sudden or unusually large price increase for an essential commodity for review.",
        sort_order=1,
    ),
    ComplaintCategorySchema(
        id="suspected-unfair-pricing",
        name="Suspected Unfair Pricing",
        description="Request review of suspected unfair or inconsistent retail pricing.",
        sort_order=2,
    ),
    ComplaintCategorySchema(
        id="suspected-price-manipulation",
        name="Suspected Price Manipulation",
        description="Report suspected hoarding or coordinated price manipulation for investigation.",
        sort_order=3,
    ),
    ComplaintCategorySchema(
        id="suspected-market-abuse",
        name="Suspected Market Abuse",
        description="Report suspected exploitative market conduct affecting consumers.",
        sort_order=4,
    ),
    ComplaintCategorySchema(
        id="incorrect-displayed-price",
        name="Incorrect Displayed Commodity Price",
        description="Report a discrepancy between posted prices and prices charged at checkout.",
        sort_order=5,
    ),
    ComplaintCategorySchema(
        id="fuel-price-complaint",
        name="Fuel Price Complaint",
        description="Report concerns regarding petrol, diesel, or kerosene pump pricing or availability.",
        sort_order=6,
    ),
    ComplaintCategorySchema(
        id="transport-fare-complaint",
        name="Transport Fare Complaint",
        description="Report suspected overcharging or irregular public transport fares.",
        sort_order=7,
    ),
    ComplaintCategorySchema(
        id="cement-construction-complaint",
        name="Cement and Construction Material Complaint",
        description="Report pricing concerns for cement, iron rods, or roofing sheets.",
        sort_order=8,
    ),
    ComplaintCategorySchema(
        id="food-agriculture-complaint",
        name="Food and Agricultural Commodity Complaint",
        description="Report pricing concerns for rice, palm oil, garri, cassava, fish, or staple foods.",
        sort_order=9,
    ),
    ComplaintCategorySchema(
        id="unfair-trading-practice",
        name="Unfair Trading Practices",
        description="Report suspected short-weight measures, tampering, or misleading unit sales.",
        sort_order=10,
    ),
    ComplaintCategorySchema(
        id="cost-of-living-concern",
        name="Other Cost-of-Living Concerns",
        description="Share other essential household cost-of-living concerns.",
        sort_order=11,
    ),
    ComplaintCategorySchema(
        id="general-platform-complaint",
        name="General Complaint About Salone PriceWatch",
        description="Report a data issue, technical problem, or general feedback about the platform.",
        sort_order=12,
    ),
)

CATEGORY_BY_ID: dict[str, ComplaintCategorySchema] = {c.id: c for c in COMPLAINT_CATEGORIES}


def sanitize_filename(filename: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", filename.strip())
    return cleaned[:120] or "attachment"


def _hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def _generate_reference(prefix: str) -> str:
    year = datetime.now(timezone.utc).year
    suffix = secrets.token_hex(3).upper()
    return f"SPW-{prefix}-{year}-{suffix}"


@dataclass
class _StoredComplaint:
    record: ComplaintPublicDetailResponse
    user_id: str | None
    tracking_token_hash: str
    contact_email: str | None
    contact_phone: str | None
    internal_notes: list[dict[str, str]] = field(default_factory=list)


class CitizenServicesStore:
    def __init__(self, rate_limit_max: int = 5, rate_limit_window_seconds: int = 60) -> None:
        self._reports: dict[str, PriceReportResponse] = {}
        self._complaints: dict[str, _StoredComplaint] = {}
        self._complaints_by_ref: dict[str, str] = {}
        self._rate_limit_max = rate_limit_max
        self._rate_limit_window = rate_limit_window_seconds
        self._submission_timestamps: dict[str, deque[float]] = defaultdict(deque)

    def clear(self) -> None:
        self._reports.clear()
        self._complaints.clear()
        self._complaints_by_ref.clear()
        self._submission_timestamps.clear()

    def check_rate_limit(self, client_key: str) -> bool:
        now = time.monotonic()
        bucket = self._submission_timestamps[client_key]
        while bucket and now - bucket[0] > self._rate_limit_window:
            bucket.popleft()
        if len(bucket) >= self._rate_limit_max:
            return False
        bucket.append(now)
        return True

    # --- Citizen Price Reports ---
    def create_price_report(self, user_id: str, payload: PriceReportCreate) -> PriceReportResponse:
        now_iso = datetime.now(timezone.utc).isoformat()
        # Duplicate detection: same user, commodity, market, date, price
        is_duplicate = any(
            r.user_id == user_id
            and r.commodity_id == payload.commodity_id
            and r.market_name.strip().lower() == payload.market_name.strip().lower()
            and r.observation_date == payload.observation_date
            and abs(r.observed_price - payload.observed_price) < 0.01
            and r.status != "WITHDRAWN"
            for r in self._reports.values()
        )

        status = (
            "DUPLICATE"
            if is_duplicate
            else "DRAFT"
            if payload.save_as_draft
            else "PENDING_REVIEW"
        )
        feedback = (
            "A matching observation for this commodity, market, and date was already submitted."
            if is_duplicate
            else None
        )
        report = PriceReportResponse(
            id=str(uuid.uuid4()),
            reference_code=_generate_reference("RPT"),
            user_id=user_id,
            commodity_id=payload.commodity_id,
            commodity_name=payload.commodity_name,
            category_name=payload.category_name,
            district_id=payload.district_id,
            market_name=payload.market_name.strip(),
            observed_price=round(payload.observed_price, 2),
            currency_code=payload.currency_code.upper(),
            unit=payload.unit.strip(),
            observation_date=payload.observation_date,
            description=payload.description.strip() if payload.description else None,
            status=status,
            review_feedback=feedback,
            is_verified_market_observation=False,
            created_at=now_iso,
            updated_at=now_iso,
        )
        self._reports[report.id] = report
        return report

    def list_reports_for_user(self, user_id: str) -> list[PriceReportResponse]:
        return [r for r in self._reports.values() if r.user_id == user_id]

    def get_report_for_user(self, report_id: str, user_id: str) -> PriceReportResponse | None:
        report = self._reports.get(report_id)
        if not report or report.user_id != user_id:
            return None
        return report

    def withdraw_report(self, report_id: str, user_id: str) -> PriceReportResponse | None:
        report = self.get_report_for_user(report_id, user_id)
        if not report:
            return None
        if report.status in ("APPROVED", "REJECTED"):
            return report
        updated = report.model_copy(
            update={"status": "WITHDRAWN", "updated_at": datetime.now(timezone.utc).isoformat()}
        )
        self._reports[report_id] = updated
        return updated

    # --- Public Complaints ---
    def create_complaint(
        self,
        payload: ComplaintCreate,
        *,
        user_id: str | None,
    ) -> ComplaintSubmissionResponse:
        category = CATEGORY_BY_ID.get(payload.category_id)
        if not category:
            raise ValueError("Unknown complaint category.")

        now_iso = datetime.now(timezone.utc).isoformat()
        complaint_id = str(uuid.uuid4())
        ref = _generate_reference("CMP")
        while ref in self._complaints_by_ref:
            ref = _generate_reference("CMP")

        raw_token = secrets.token_urlsafe(18)
        token_hash = _hash_token(raw_token)

        effective_user_id = None if payload.is_anonymous else user_id
        detail = ComplaintPublicDetailResponse(
            id=complaint_id,
            reference_code=ref,
            category_id=category.id,
            category_name=category.name,
            subject=payload.subject.strip(),
            description=payload.description.strip(),
            commodity_id=payload.commodity_id,
            district_id=payload.district_id,
            location_name=payload.location_name.strip() if payload.location_name else None,
            incident_date=payload.incident_date,
            expected_price=round(payload.expected_price, 2)
            if payload.expected_price is not None
            else None,
            actual_price=round(payload.actual_price, 2)
            if payload.actual_price is not None
            else None,
            currency_code=payload.currency_code.upper(),
            is_anonymous=payload.is_anonymous,
            status="SUBMITTED",
            public_response=None,
            status_history=[
                ComplaintStatusHistoryItem(
                    status="SUBMITTED",
                    public_note="Complaint submitted and queued for intake review.",
                    created_at=now_iso,
                )
            ],
            created_at=now_iso,
            updated_at=now_iso,
        )

        self._complaints[complaint_id] = _StoredComplaint(
            record=detail,
            user_id=effective_user_id,
            tracking_token_hash=token_hash,
            contact_email=payload.contact_email.strip() if payload.contact_email else None,
            contact_phone=payload.contact_phone.strip() if payload.contact_phone else None,
        )
        self._complaints_by_ref[ref] = complaint_id

        return ComplaintSubmissionResponse(
            id=complaint_id,
            reference_code=ref,
            tracking_token=raw_token,
            category_id=category.id,
            category_name=category.name,
            subject=detail.subject,
            status="SUBMITTED",
            submitted_at=now_iso,
            tracking_instructions=(
                "Keep both your Reference Number and your private Tracking Code safe. "
                "Both are required to check updates securely."
            ),
        )

    def list_complaints_for_user(self, user_id: str) -> list[ComplaintPublicDetailResponse]:
        return [
            entry.record
            for entry in self._complaints.values()
            if entry.user_id is not None and entry.user_id == user_id
        ]

    def get_complaint_for_user(
        self, complaint_id: str, user_id: str
    ) -> ComplaintPublicDetailResponse | None:
        entry = self._complaints.get(complaint_id)
        if not entry or entry.user_id != user_id:
            return None
        return entry.record

    def track_complaint_securely(
        self, reference_code: str, tracking_token: str
    ) -> ComplaintPublicDetailResponse | None:
        complaint_id = self._complaints_by_ref.get(reference_code.strip().upper())
        if not complaint_id:
            return None
        entry = self._complaints.get(complaint_id)
        if not entry:
            return None
        provided_hash = _hash_token(tracking_token.strip())
        if not hmac.compare_digest(provided_hash, entry.tracking_token_hash):
            return None
        # Strictly returns ONLY public fields — NEVER internal_notes
        return entry.record

    def add_internal_note_server_only(self, complaint_id: str, note: str) -> bool:
        entry = self._complaints.get(complaint_id)
        if not entry:
            return False
        entry.internal_notes.append(
            {"note": note, "created_at": datetime.now(timezone.utc).isoformat()}
        )
        return True

    def update_status_server_only(
        self, complaint_id: str, status: ComplaintStatus, public_note: str | None = None
    ) -> ComplaintPublicDetailResponse | None:
        entry = self._complaints.get(complaint_id)
        if not entry:
            return None
        now_iso = datetime.now(timezone.utc).isoformat()
        new_history = [
            *entry.record.status_history,
            ComplaintStatusHistoryItem(status=status, public_note=public_note, created_at=now_iso),
        ]
        updated = entry.record.model_copy(
            update={
                "status": status,
                "public_response": public_note or entry.record.public_response,
                "status_history": new_history,
                "updated_at": now_iso,
            }
        )
        entry.record = updated
        return updated


citizen_services_store = CitizenServicesStore()
