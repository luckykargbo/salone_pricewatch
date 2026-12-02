"""Backend API & security tests for Phase 12 Citizen Price Reports & Public Complaints."""
from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app
from app.services.citizen_services_store import citizen_services_store

client = TestClient(app)

USER_A_HEADERS = {"Authorization": "Bearer citizen-user-a-token"}
USER_B_HEADERS = {"Authorization": "Bearer citizen-user-b-token"}


def _valid_report_payload(**overrides):
    base = {
        "commodity_id": "local-parboiled-rice",
        "commodity_name": "Local Parboiled Rice",
        "category_name": "Food and Agriculture",
        "district_id": "western-area-urban",
        "market_name": "Freetown Central Market",
        "observed_price": 28.5,
        "currency_code": "SLE",
        "unit": "1 kg",
        "observation_date": "2026-12-02",
        "description": "Observed at central retail stall.",
    }
    base.update(overrides)
    return base


def _valid_complaint_payload(**overrides):
    base = {
        "category_id": "suspected-unfair-pricing",
        "subject": "Unexpected rice bag price increase",
        "description": "Retailer displayed one price on the sign and requested a much higher amount at checkout.",
        "commodity_id": "imported-white-rice-50kg",
        "district_id": "bo",
        "location_name": "Bo Central Market",
        "incident_date": "2026-12-01",
        "expected_price": 950.0,
        "actual_price": 1250.0,
        "currency_code": "SLE",
        "is_anonymous": False,
    }
    base.update(overrides)
    return base


# --- Citizen Price Reporting Tests ---


def test_price_report_submission_duplicate_withdrawal_and_isolation():
    citizen_services_store.clear()

    # Unauthenticated citizen cannot submit a verified-identity report
    unauth = client.post("/api/v1/reports", json=_valid_report_payload())
    assert unauth.status_code == 401

    # Valid submission
    res = client.post("/api/v1/reports", json=_valid_report_payload(), headers=USER_A_HEADERS)
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["reference_code"].startswith("SPW-RPT-")
    assert body["status"] == "PENDING_REVIEW"
    assert body["is_verified_market_observation"] is False

    # Duplicate detection
    dup = client.post("/api/v1/reports", json=_valid_report_payload(), headers=USER_A_HEADERS)
    assert dup.status_code == 201
    assert dup.json()["status"] == "DUPLICATE"

    # Isolation: User B cannot view User A's report
    other_list = client.get("/api/v1/reports/me", headers=USER_B_HEADERS)
    assert other_list.status_code == 200
    assert other_list.json() == []
    other_detail = client.get(f"/api/v1/reports/{body['id']}", headers=USER_B_HEADERS)
    assert other_detail.status_code == 404

    # Withdrawal
    withdrawn = client.post(f"/api/v1/reports/{body['id']}/withdraw", headers=USER_A_HEADERS)
    assert withdrawn.status_code == 200
    assert withdrawn.json()["status"] == "WITHDRAWN"


def test_price_report_validation_attachment_and_unauthorized_approval():
    citizen_services_store.clear()

    # Invalid negative price
    bad_price = client.post(
        "/api/v1/reports", json=_valid_report_payload(observed_price=-10), headers=USER_A_HEADERS
    )
    assert bad_price.status_code == 422

    # Disallowed attachment MIME type (.exe)
    bad_attach = client.post(
        "/api/v1/reports",
        json=_valid_report_payload(
            attachment={
                "filename": "malware.exe",
                "mime_type": "application/x-msdownload",
                "file_size_bytes": 1024,
            }
        ),
        headers=USER_A_HEADERS,
    )
    assert bad_attach.status_code == 422

    # Unauthorized self-approval attempt
    approve_unauth = client.post("/api/v1/reports/some-id/review")
    assert approve_unauth.status_code == 401
    approve_citizen = client.post("/api/v1/reports/some-id/review", headers=USER_A_HEADERS)
    assert approve_citizen.status_code == 403


# --- Public Citizen Complaint Tests ---


def test_complaint_categories_are_public_and_neutral():
    res = client.get("/api/v1/complaints/categories")
    assert res.status_code == 200
    cats = res.json()
    assert len(cats) == 12
    assert any(c["id"] == "suspected-unfair-pricing" for c in cats)


def test_guest_and_anonymous_complaint_submission_and_secure_tracking():
    citizen_services_store.clear()

    # Guest submission WITHOUT auth headers
    res = client.post("/api/v1/complaints", json=_valid_complaint_payload(is_anonymous=True))
    assert res.status_code == 201, res.text
    sub = res.json()
    assert sub["reference_code"].startswith("SPW-CMP-")
    assert len(sub["tracking_token"]) >= 16
    assert sub["status"] == "SUBMITTED"

    # Add an internal reviewer note server-side and verify citizens NEVER see it
    citizen_services_store.add_internal_note_server_only(
        sub["id"], "CONFIDENTIAL INTERNAL INVESTIGATOR NOTE"
    )
    citizen_services_store.update_status_server_only(
        sub["id"], "UNDER_REVIEW", "Assigned to regional monitoring desk."
    )

    # Guessing reference number with wrong token must FAIL (404)
    bad_track = client.post(
        "/api/v1/complaints/track",
        json={"reference_code": sub["reference_code"], "tracking_token": "wrong-token-value-123"},
    )
    assert bad_track.status_code == 404

    # Valid reference + tracking token returns ONLY public fields & status history
    good_track = client.post(
        "/api/v1/complaints/track",
        json={"reference_code": sub["reference_code"], "tracking_token": sub["tracking_token"]},
    )
    assert good_track.status_code == 200
    detail = good_track.json()
    assert detail["status"] == "UNDER_REVIEW"
    assert len(detail["status_history"]) == 2
    assert "internal_notes" not in detail
    assert "CONFIDENTIAL" not in str(detail)


def test_registered_complaint_isolation_rate_limit_and_unauthorized_status_updates():
    citizen_services_store.clear()

    # Registered User A submits complaint
    res = client.post("/api/v1/complaints", json=_valid_complaint_payload(), headers=USER_A_HEADERS)
    assert res.status_code == 201
    cid = res.json()["id"]

    # User A sees it; User B cannot
    assert len(client.get("/api/v1/complaints/me", headers=USER_A_HEADERS).json()) == 1
    assert client.get("/api/v1/complaints/me", headers=USER_B_HEADERS).json() == []
    assert client.get(f"/api/v1/complaints/{cid}", headers=USER_B_HEADERS).status_code == 404

    # Unauthorized status update & internal note attempts
    assert (
        client.post(
            f"/api/v1/complaints/{cid}/status",
            json={"status": "RESOLVED"},
            headers=USER_A_HEADERS,
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/v1/complaints/{cid}/internal-notes",
            json={"note": "Trying to inject note"},
            headers=USER_A_HEADERS,
        ).status_code
        == 403
    )

    # Public submission rate limiting (max 5 per 60s window; 1 already sent -> 4 more succeed, 6th returns 429)
    for _ in range(4):
        ok = client.post("/api/v1/complaints", json=_valid_complaint_payload())
        assert ok.status_code == 201
    limited = client.post("/api/v1/complaints", json=_valid_complaint_payload())
    assert limited.status_code == 429
