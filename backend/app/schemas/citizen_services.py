"""Pydantic v2 schemas for Phase 12 Citizen Price Reporting and Public Complaints."""
from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field, field_validator

PriceReportStatus = Literal[
    "DRAFT",
    "SUBMITTED",
    "PENDING_REVIEW",
    "UNDER_REVIEW",
    "NEEDS_ADDITIONAL_INFO",
    "APPROVED",
    "REJECTED",
    "DUPLICATE",
    "WITHDRAWN",
]

ComplaintStatus = Literal[
    "SUBMITTED",
    "RECEIVED",
    "UNDER_REVIEW",
    "AWAITING_ADDITIONAL_INFO",
    "REFERRED_TO_AUTHORITY",
    "RESOLVED",
    "REJECTED",
    "CLOSED",
]

ALLOWED_ATTACHMENT_MIMES = frozenset({"image/jpeg", "image/png", "image/webp", "application/pdf"})
MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024  # 5 MB


class AttachmentMetadataInput(BaseModel):
    filename: str = Field(..., min_length=1, max_length=160)
    mime_type: str = Field(..., min_length=3, max_length=80)
    file_size_bytes: int = Field(..., gt=0, le=MAX_ATTACHMENT_BYTES)

    @field_validator("mime_type")
    @classmethod
    def validate_mime(cls, value: str) -> str:
        normalized = value.strip().lower()
        if normalized not in ALLOWED_ATTACHMENT_MIMES:
            raise ValueError(
                f"Unsupported attachment MIME type '{value}'. Allowed: JPEG, PNG, WebP, PDF."
            )
        return normalized


class PriceReportCreate(BaseModel):
    commodity_id: str = Field(..., min_length=2, max_length=80)
    commodity_name: str = Field(..., min_length=2, max_length=120)
    category_name: str | None = Field(default=None, max_length=100)
    district_id: str = Field(..., min_length=2, max_length=60)
    market_name: str = Field(..., min_length=2, max_length=120)
    observed_price: float = Field(..., gt=0, le=100_000_000)
    currency_code: str = Field(default="SLE", min_length=3, max_length=5)
    unit: str = Field(..., min_length=1, max_length=40)
    observation_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    description: str | None = Field(default=None, max_length=1000)
    attachment: AttachmentMetadataInput | None = None
    save_as_draft: bool = False


class PriceReportResponse(BaseModel):
    id: str
    reference_code: str
    user_id: str
    commodity_id: str
    commodity_name: str
    category_name: str | None = None
    district_id: str
    market_name: str
    observed_price: float
    currency_code: str
    unit: str
    observation_date: str
    description: str | None = None
    status: PriceReportStatus
    review_feedback: str | None = None
    is_verified_market_observation: bool = False
    created_at: str
    updated_at: str


class ComplaintCategorySchema(BaseModel):
    id: str
    name: str
    description: str
    sort_order: int


class ComplaintCreate(BaseModel):
    category_id: str = Field(..., min_length=2, max_length=80)
    subject: str = Field(..., min_length=4, max_length=160)
    description: str = Field(..., min_length=10, max_length=3000)
    commodity_id: str | None = Field(default=None, max_length=80)
    district_id: str = Field(..., min_length=2, max_length=60)
    location_name: str | None = Field(default=None, max_length=140)
    incident_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    expected_price: float | None = Field(default=None, gt=0)
    actual_price: float | None = Field(default=None, gt=0)
    currency_code: str = Field(default="SLE", min_length=3, max_length=5)
    contact_email: str | None = Field(default=None, max_length=160)
    contact_phone: str | None = Field(default=None, max_length=40)
    is_anonymous: bool = False
    attachment: AttachmentMetadataInput | None = None


class ComplaintStatusHistoryItem(BaseModel):
    status: ComplaintStatus
    public_note: str | None = None
    created_at: str


class ComplaintSubmissionResponse(BaseModel):
    id: str
    reference_code: str
    tracking_token: str
    category_id: str
    category_name: str
    subject: str
    status: ComplaintStatus
    submitted_at: str
    tracking_instructions: str


class ComplaintPublicDetailResponse(BaseModel):
    id: str
    reference_code: str
    category_id: str
    category_name: str
    subject: str
    description: str
    commodity_id: str | None = None
    district_id: str
    location_name: str | None = None
    incident_date: str
    expected_price: float | None = None
    actual_price: float | None = None
    currency_code: str
    is_anonymous: bool
    status: ComplaintStatus
    public_response: str | None = None
    status_history: list[ComplaintStatusHistoryItem] = Field(default_factory=list)
    created_at: str
    updated_at: str


class ComplaintTrackRequest(BaseModel):
    reference_code: str = Field(..., min_length=8, max_length=40)
    tracking_token: str = Field(..., min_length=12, max_length=128)


class ComplaintStatusUpdateRequest(BaseModel):
    status: ComplaintStatus
    public_note: str | None = Field(default=None, max_length=1000)


class ComplaintInternalNoteCreate(BaseModel):
    note: str = Field(..., min_length=3, max_length=2000)
