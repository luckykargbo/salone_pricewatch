# Phase 10 — Build & Deployment Guide

---

## 1. Environment Configuration

Copy `.env.example` (or `mobile/.env.example`) to `mobile/.env` and configure:

- `EXPO_PUBLIC_SUPABASE_URL` — Your Supabase project URL
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Your Supabase publishable (`anon`) key (**never** `service_role`)
- `EXPO_PUBLIC_API_BASE_URL` — Deployed Python FastAPI forecasting backend URL
- `EXPO_PUBLIC_APP_ENV` — `development`, `preview`, or `production`

## 2. Running Locally

### Mobile Application (Expo)
```powershell
cd c:\Users\USER\Desktop\sdg\mobile
npm.cmd install
npx.cmd expo start
```

### Python FastAPI Forecasting Backend
```powershell
cd c:\Users\USER\Desktop\sdg\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Offline ML Training Job
```powershell
cd c:\Users\USER\Desktop\sdg\backend
.\.venv\Scripts\python.exe -m app.ml.train --input path\to\verified_observations.json --horizon 7
```

## 3. EAS Development & Production Builds (`mobile/eas.json`)

```powershell
cd c:\Users\USER\Desktop\sdg\mobile
npx.cmd eas build --profile development --platform android
npx.cmd eas build --profile development --platform ios
npx.cmd eas build --profile preview --platform android
npx.cmd eas build --profile production --platform all
```

## 4. Production Deployment Checklist

- [ ] Provision production Supabase secrets and verify `get_advisors(type="security")` has 0 lints.
- [ ] Deploy FastAPI backend behind HTTPS with restricted CORS origins and rate limiting.
- [ ] Configure Expo Push Notification credentials (FCM server key for Android, APNs key for iOS).
- [ ] Complete Phase 9 (Citizen Price Reporting) if community submissions are required before launch.
- [ ] Ingest verified historical Sierra Leone market observations and run offline ML training.
- [ ] Perform manual QA on physical Android and iOS devices before App Store / Google Play submission.
