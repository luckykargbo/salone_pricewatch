# Final System Architecture — Salone PriceWatch

## High-Level Architecture

```text
Citizen Mobile Application (React Native 0.88 / TypeScript / Expo SDK 58 / Expo Router)
  ├── Presentation & Navigation Layer (29 routes, 5 tabs + AppDrawerMenu)
  ├── State Layer (ThemeProvider, AppStateProvider, AuthProvider, AccountProvider, OfflineProvider, DrawerProvider)
  ├── Error & Resilience Layer (AppErrorBoundary, AsyncStorage public cache, Expo SecureStore auth tokens)
  └── Service & API Layer
        ├── Supabase Auth (PKCE, Email Verification, Password Recovery, Custom SMTP)
        ├── Supabase PostgreSQL (17 RLS-protected tables via publishable key only)
        └── Python FastAPI Backend (Authoritative ML Forecasting & Serving API)
              ├── Data Preparation & EDA (pandas / NumPy)
              ├── Chronological 5-Model Benchmarking (scikit-learn + baselines)
              └── TTL-Cached Read-Only Forecast Store (never trains on HTTP requests)
```

## Architectural Boundaries
- **Zero ML on Mobile:** All statistical and machine-learning calculations execute strictly on the Python backend.
- **Zero Service-Role Keys on Mobile:** Mobile uses only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- **Strict Data Separation:** Observed Market Prices, Official Government Announcements, and ML Forecasts remain separate across database tables, API schemas, charts, and caches.
