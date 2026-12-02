"""Verify Phase 11 branded transactional email templates and secret hygiene."""
from __future__ import annotations

from pathlib import Path

TEMPLATES_DIR = Path(__file__).resolve().parents[2] / "supabase" / "email-templates"
REQUIRED_TEMPLATES = (
    "confirm-signup.html",
    "reset-password.html",
    "email-change.html",
)


def test_branded_email_templates_exist_and_have_required_brand_and_placeholders():
    for filename in REQUIRED_TEMPLATES:
        path = TEMPLATES_DIR / filename
        assert path.exists(), f"Missing required email template: {filename}"
        html = path.read_text(encoding="utf-8")
        assert "Salone PriceWatch" in html
        assert "Know the price. Understand the change. Stay informed." in html
        assert "{{ .ConfirmationURL }}" in html
        assert "#0F294A" in html
        # Ensure no accidental secrets or SMTP passwords exist in templates
        assert "smtp.gmail.com" not in html.lower()
        assert "password:" not in html.lower()
