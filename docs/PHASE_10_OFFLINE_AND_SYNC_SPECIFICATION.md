# Phase 10 — Offline Support & Data Synchronization Specification

**Modules:** `mobile/src/services/offline/offlineSyncService.ts`, `mobile/src/stores/offlineStore.tsx`, `mobile/src/app/settings/index.tsx`

---

## 1. Local Caching Architecture

Salone PriceWatch caches only **public, non-sensitive** read data in AsyncStorage so citizens in low-connectivity regions of Sierra Leone can continue viewing previously fetched information:

| Cache Scope | Storage Key / Prefix | Sensitive Credentials? |
|---|---|---|
| Commodity Catalogue | `@salone_pricewatch/catalogue_cache_v1` | No |
| Dashboard Summary | `@salone_pricewatch/dashboard_cache*` | No |
| Official Announcements | `@salone_pricewatch/announcements_cache*` | No |
| Backend Price Forecasts | `salone_pricewatch_forecast_v1:*` | No |
| Sync Metadata & Timestamps | `@salone_pricewatch/offline_sync_meta_v1` | No |
| Theme Preference | `@salone_pricewatch/theme_preference` | No |
| **Auth Tokens / Sessions** | **Expo SecureStore** | **Yes (encrypted hardware/keychain store; NEVER in AsyncStorage)** |

## 2. Honesty & Provenance Guarantees

- **Cached data is never presented as live data:** Every cached price observation retains its original `observedAt` date, market, and source; every forecast retains its `forecastGeneratedAt` timestamp.
- **No fabricated offline updates:** Offline mode never synthesizes new prices or announcements.
- **Clear Public Cache:** `clearPublicCachedData()` deletes only public cache prefixes and never touches SecureStore tokens or user theme preferences.

## 3. Synchronization Behaviour

`performSafeSync()` probes the configured backend (`EXPO_PUBLIC_API_BASE_URL/health` or `EXPO_PUBLIC_SUPABASE_URL/auth/v1/health`) with a 6-second timeout:
- **HTTP 200 confirmed:** Updates `lastSyncedAt` to the current UTC timestamp and sets `syncStatus = 'synced'`.
- **Non-200 HTTP response:** Preserves previous `lastSyncedAt` and sets `syncStatus = 'error'`.
- **Network / timeout error:** Preserves previous `lastSyncedAt`, sets `isOffline = true` and `syncStatus = 'offline'`, and surfaces an offline banner on **My Profile** and **App Settings**.
- **No remote URL configured:** Honestly reports `syncStatus = 'idle'` without claiming server synchronization occurred.
