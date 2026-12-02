# Development Setup Guide — Salone PriceWatch

## Prerequisites
- **Node.js** 20+ and npm (on Windows PowerShell, use `npm.cmd` and `npx.cmd`)
- **Python** 3.11+ (verified on Python 3.15.2)
- **Supabase** project (`EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)

## 1. Environment Configuration
1. Copy `.env.example` to `mobile/.env`.
2. Provide your Supabase URL and **publishable (`anon`)** key only — never place a `service_role` key in `mobile/.env`.
3. Set `EXPO_PUBLIC_API_BASE_URL` to your local or deployed Python FastAPI backend URL (e.g., `http://localhost:8000`).

## 2. Mobile Application (`mobile/`)
```powershell
cd c:\Users\USER\Desktop\sdg\mobile
npm.cmd install
npx.cmd expo start
```

## 3. Python FastAPI Backend (`backend/`)
```powershell
cd c:\Users\USER\Desktop\sdg\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## 4. Verification Commands
```powershell
cd c:\Users\USER\Desktop\sdg\mobile
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npx.cmd expo export --platform android --platform ios --output-dir .expo-verify-final

cd c:\Users\USER\Desktop\sdg\backend
.\.venv\Scripts\python.exe -m pytest -v
```
