# Phase 12 — Security & Privacy Report

- **Database RLS (22 Tables Live):** All 5 new Phase 12 tables (`citizen_price_reports`, `complaint_categories`, `citizen_complaints`, `complaint_status_history`, `complaint_internal_notes`, `complaint_attachments`) have RLS enabled. `get_advisors(type="security")` returned **0 WARN/ERROR lints** (only 1 expected `INFO` confirming zero citizen policies on `complaint_internal_notes`).
- **Guest Complaint Isolation:** Anonymous users CANNOT read `citizen_complaints`. Guest tracking requires BOTH `reference_code` AND cryptographic `tracking_token` verified via SHA-256 + constant-time `hmac.compare_digest`.
- **Internal Reviewer Note Isolation:** Stored in a separate table with zero citizen RLS SELECT policies and excluded from all citizen API schemas.
- **Spam & Abuse Protection:** Sliding-window rate limiting (`5` submissions / `60s`, HTTP `429`), strict attachment MIME allowlist (`JPEG`, `PNG`, `WebP`, `PDF`), 5 MB max size, and filename sanitization.
- **Honest Anonymity Disclosure:** Anonymous mode omits account identity and contact details, while clearly noting in the UI that infrastructure/server logs may still record technical request metadata.
- **Secret Hygiene:** Zero `service_role` keys, SMTP passwords, Android keystores, or Apple private signing keys exist anywhere in the workspace.
