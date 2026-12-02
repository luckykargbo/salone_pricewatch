# Phase 12 — Citizen Price Reporting Specification

- **Database:** `public.citizen_price_reports` (applied via migration `salone_pricewatch_phase_12_citizen_reports_and_complaints`, owner-scoped RLS preventing citizens from self-approving).
- **Lifecycle:** `DRAFT`, `SUBMITTED`, `PENDING_REVIEW`, `UNDER_REVIEW`, `NEEDS_ADDITIONAL_INFO`, `APPROVED`, `REJECTED`, `DUPLICATE`, `WITHDRAWN`.
- **Backend Endpoints:** `POST /api/v1/reports`, `GET /api/v1/reports/me`, `GET /api/v1/reports/{report_id}`, `POST /api/v1/reports/{report_id}/withdraw`, and strictly protected `POST /api/v1/reports/{report_id}/review` (`401`/`403` for citizens).
- **Mobile Screens:** `mobile/src/app/reports/submit.tsx` and `mobile/src/app/reports/index.tsx` integrated into **My Profile** and **AppDrawerMenu**.
- **Data Integrity:** Citizen reports NEVER automatically become verified market observations (`is_verified_market_observation = false`).
