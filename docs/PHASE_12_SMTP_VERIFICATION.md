# Phase 12 — SMTP & Email Verification Report

- **Branded Templates Ready (`supabase/email-templates/`):**
  - `confirm-signup.html`
  - `reset-password.html`
  - `email-change.html`
  - `complaint-acknowledgment.html`
  - `complaint-status-update.html`
  - `price-report-acknowledgment.html`
- **Automated Template & Secret-Hygiene Check:** **PASS** (`backend/tests/test_email_templates.py`).
- **Live SMTP Delivery Status:** **BLOCKED (External Dashboard Action Required)** — SMTP credentials (Gmail App Password for testing, or Resend/Brevo/Amazon SES for national production) must be entered directly in **Supabase Dashboard -> Authentication -> SMTP Settings** by the project owner. Never store SMTP passwords in React Native, `.env` committed to Git, or documentation.
