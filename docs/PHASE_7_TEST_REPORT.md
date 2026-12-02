# Phase 7 Test Report — Salone PriceWatch

**Important Disclosure:** All push token registration, notification feed, subscription, and preference tests below are **unit and component tests** using mocked `expo-notifications` and AsyncStorage. Live backend push delivery and physical Android/iOS device push testing require configuring EAS `projectId`, FCM v1 (Android), APNs (iOS), and deploying the FastAPI notification delivery worker (see `docs/PHASE_7_PUSH_NOTIFICATION_SETUP.md`).

---

## 1. Executed Verification Commands & Results

| Command | Test Layer | Result | Details |
| --- | --- | --- | --- |
| `npm.cmd run typecheck` (`tsc --noEmit`) | Static analysis | **PASS** (`exit 0`) | 0 TypeScript errors |
| `npm.cmd run lint` (`expo lint`) | Static analysis | **PASS** (`exit 0`) | 0 ESLint errors (8 pre-existing test-mock warnings) |
| `npm.cmd test` (`jest --watchAll=false`) | Unit & component | **PASS** (`exit 0`) | **17 / 17 suites passed, 165 / 165 tests passed** (`51.38s`) |
| `npx.cmd expo export --platform android` | Bundle verification | **PASS** (`exit 0`) | Android Hermes bundle compiled cleanly |
| Live FCM/APNs device push test | Physical device | **Not yet run** | Pending EAS `projectId`, FCM/APNs credentials, and FastAPI worker |

---

## 2. Phase 7 Test Coverage Breakdown

### `src/__tests__/notificationsService.test.ts` (8 tests — PASS)
- Price alert threshold evaluation (`evaluatePriceAlertQualification`): 12% verified increase qualifies & flags significant (≥10%), 2% minor change rejected below 5%, unverified observations rejected, incompatible units (`1 kg` vs `50 kg bag`) rejected.
- Quiet hours evaluation (`isWithinQuietHours`): overnight `22:00–07:00` and daytime `13:00–15:00` windows plus invalid time rejection.
- Duplicate notification prevention (`deduplicateNotifications`): deduplicates by `id` and `eventKey`.
- Safe route resolution (`resolveNotificationRoute`): commodity alert, price movement intelligence, announcement detail, and missing-ID safe fallbacks.
- Per-user commodity subscription create/list/remove persistence.
- Extended notification preference persistence (including threshold & quiet hours).
- Offline notification cache fallback (`isCached: true`) and unconnected empty state.
- Mocked push token registration: permission denied, missing EAS `projectId`, and token granted (`ExponentPushToken[...]`).

### `src/__tests__/notificationsScreens.test.tsx` (4 tests — PASS)
- `NotificationCentreView`: loading, error + `Try Again`, guest prompt + Sign In CTA, empty state, offline cache banner, Mark All Read, Mark as Read, Dismiss, and tap-to-navigate.
- `NotificationPreferencesView`: threshold chips (`10%`), frequency chips (`DAILY_SUMMARY`), Register Device Push button, and Save Preferences button.
- `SubscriptionsView`: commodity follow/unsubscribe toggle callback.

### Phase 1–6 Regression Suites (15 suites — ALL PASS)
- Zero regressions across Phases 1–6 (`authNavigation.test.tsx`, `homeDashboard.test.tsx`, `commodityCatalogueScreens.test.tsx`, `priceIntelligenceView.test.tsx`, `announcementsScreens.test.tsx`, etc.).
