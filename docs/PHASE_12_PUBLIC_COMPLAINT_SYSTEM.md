# Phase 12 — Public Citizen Complaint System

## Access Model
- **Open to ALL citizens:** Both **guest citizens** (no account required, including anonymous mode) and **registered citizens** can submit complaints.
- **12 Neutral Configurable Categories:** Seeded in `public.complaint_categories` and exposed via `GET /api/v1/complaints/categories` using neutral language (*"Suspected Unfair Pricing"*, *"Request for review"*).
- **Collision-Resistant Reference & Secure Guest Tracking:** Every complaint receives a unique reference (`SPW-CMP-YYYY-XXXXXX`) and a secret `tracking_token` (stored as a SHA-256 hash in `tracking_token_hash`). Knowing or guessing the reference number alone returns `404` — both reference and token are required via `POST /api/v1/complaints/track` using constant-time comparison (`hmac.compare_digest`).
- **Strict Privacy & Separation:**
  - Anonymous users have ZERO `SELECT` policy on `public.citizen_complaints`.
  - Internal reviewer notes live in `public.complaint_internal_notes` with ZERO citizen read policies and are never included in API responses.
  - Sliding-window rate limiting (`5` submissions / `60s`) protects public endpoints against spam (`HTTP 429`).
- **Mobile Screens:** `mobile/src/app/complaints/submit.tsx` & `mobile/src/app/complaints/index.tsx`.
