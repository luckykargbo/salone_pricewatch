# Salone PriceWatch

**A Data-Driven National Essential Commodity Price Monitoring, Forecasting and Public Notification System for Sierra Leone.**

> *Know the price. Understand the change. Stay informed.*

## Architecture

- **Mobile Application (`mobile/`):** React Native `0.88.1`, TypeScript, Expo SDK `58.1.0`, Expo Router, `react-native-svg`, Expo Notifications, Expo SecureStore, AsyncStorage.
- **Forecasting Backend (`backend/`):** Python 3, FastAPI, Pydantic v2, pandas, NumPy, scikit-learn (authoritative server-side ML; zero ML on client devices).
- **Database & Auth (`supabase/`):** Supabase PostgreSQL with Row Level Security (17 tables) and Supabase Auth (PKCE).

## Quick Start

### 1. Mobile Application
```powershell
cd mobile
copy .env.example .env   # Fill in EXPO_PUBLIC_SUPABASE_URL & EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm.cmd install
npx.cmd expo start
```

### 2. Python FastAPI Forecasting Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Run Automated Verification
```powershell
# Mobile (TypeScript, ESLint, Jest)
cd mobile
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test

# Backend (pytest)
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

## Documentation

See `docs/` for complete specifications, audits, and phase reports (`PHASE_1` through `PHASE_10`, plus `docs/DEVELOPMENT_SETUP.md` and `docs/PHASE_10_BUILD_AND_DEPLOYMENT_GUIDE.md`).
