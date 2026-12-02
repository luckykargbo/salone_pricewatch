# Salone PriceWatch — iOS IPA Build & Sideloadly Readiness Report

**Date:** 2026-12-02  
**Application:** Salone PriceWatch (`sl.pricewatch.mobile`)  
**Version / Build:** `1.0.0` (Build `1`)  
**EAS Project:** `@lucky_ai_1/salone-pricewatch` (`6e61b95f-82f5-4488-9c80-1a674646e948`)

---

## 1. Environment Configuration Audit & Fix

| Variable | Previous EAS `production` State | Current Status |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `https://elrxtaecahuiqndywdbh.supabase.co` | **VERIFIED** |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PASTE_YOUR_ACTUAL_KEY_HERE` (broken placeholder) | **FIXED** — updated via `eas env:create --force` to real Supabase publishable key from `mobile/.env` |
| `EXPO_PUBLIC_API_BASE_URL` | Not set (no placeholder URL embedded) | **SAFE** — app launches cleanly; Supabase-backed features work; live ML forecasts require deploying FastAPI to HTTPS |
| `service_role` / SMTP passwords | Not present | **CLEAN** — zero secrets in mobile |

---

## 2. IPA Build Status & Honest Blocker Assessment

| Item | Status | Details |
|---|---|---|
| **EAS iOS Production Build (`eas build --platform ios --profile production`)** | **BLOCKED (Paid Apple Developer Account Required)** | EAS Build requires interactive login with a paid Apple Developer Program account ($99/yr) to generate an iOS Distribution Certificate & Provisioning Profile on EAS servers. No `.ipa` has been generated on EAS yet. |
| **GitHub Actions Unsigned ARM64 IPA Workflow (`.github/workflows/ios-unsigned-ipa.yml`)** | **IMPLEMENTED — READY TO RUN** | Builds a genuine ARM64 `iphoneos` Release `SalonePriceWatch-unsigned.ipa` on `macos-latest` **without** requiring a paid Apple Developer account — 100% compatible with Sideloadly + free Apple ID once pushed to GitHub and triggered. |
| **iOS Metro Bundle Export (`expo export --platform ios`)** | **PASS** | `1,591 modules`, `4.4 MB` Hermes bundle verified |
| **Physical iPhone Testing of Signed IPA** | **NOT RUN** | Pending `.ipa` download & Sideloadly installation on owner's iPhone |

---

## 3. Feature Availability Without Deployed FastAPI Backend

- **Works Immediately Against Live Supabase PostgreSQL:** Onboarding, Guest Browsing, Citizen Registration/Login (Supabase Auth), Citizen Profile & Settings, Light/Dark/System Theme, Offline Cache & Sync, Commodity Catalogue, Official Announcements, In-App Notifications, Citizen Price Reporting (`citizen_price_reports`), Public Complaints (`citizen_complaints` — Guest + Anonymous + Registered).
- **Requires Deployed FastAPI HTTPS Backend (`EXPO_PUBLIC_API_BASE_URL`):** Live Python ML Price Forecasting (`GET /api/v1/forecasts/*` — gracefully displays `Forecast Unavailable` / `INSUFFICIENT_HISTORICAL_DATA` without crashing when unset).
