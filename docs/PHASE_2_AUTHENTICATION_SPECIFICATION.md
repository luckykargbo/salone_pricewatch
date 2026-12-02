# Phase 2 Authentication Specification — Salone PriceWatch

## 1. Authentication State Machine (`mobile/src/features/auth/authStatus.ts`, `mobile/src/stores/authStore.tsx`)

| State (`AuthStatus`) | Meaning | Navigation Behaviour |
| --- | --- | --- |
| `initializing` | Restoring persisted session from SecureStore (capped at `5000ms` via `RESTORE_TIMEOUT_MS`) | Guests bypass waiting and go straight to `/(tabs)/home`; non-guests wait on Splash until resolved |
| `guest` | Citizen chose **Continue as Guest** | Full access to public tabs (`Home`, `Prices`, `Explore`, `Alerts`, `Profile`); `/account/*` shows `AccountGate` sign-in prompt |
| `unauthenticated` | No active session and not in guest mode | Lands on `/welcome` or auth routes |
| `verification-pending` | Registration or unverified sign-in awaiting email link | Shows `/auth/verify-email` with resend action |
| `password-recovery` | Recovery link exchanged via PKCE code | Locks into `/auth/reset-password` until new password is saved (persisted via recovery flag) |
| `authenticated` | Valid Supabase session active | Unlocks `/account/*` setup/management screens & personalized dashboard context |

## 2. Session Security & Storage

- **Token Storage (`mobile/src/services/supabase/secureSessionStorage.ts`):** Uses `expo-secure-store` (chunked for values exceeding OS Keychain/Keystore item limits) so access/refresh tokens are never stored in plain AsyncStorage.
- **No Password Storage:** Passwords are never persisted locally and never logged.
- **PKCE Link Exchange:** Only PKCE authorization codes are exchanged (`exchangeCodeForSession`), preventing token injection from crafted external links.
- **Safe Error Mapping (`mobile/src/services/auth/authErrors.ts`):** Provider error messages are never displayed raw; unknown email addresses and email send rate limits return neutral confirmation messages on recovery and verification resend so account existence is never leaked.
- **Secure Sign-Out:** Uses `scope: 'local'` so logout succeeds even when offline, and password reset calls `scope: 'others'` to revoke sessions on other devices.

## 3. Phase 2 Screen & State Coverage

1. **Citizen Registration** — `mobile/src/app/auth/create-account.tsx` (full name, email, password with strength guidance & toggle, confirm password, optional phone, terms/privacy consent, validation, duplicate-submit guard).
2. **Citizen Login** — `mobile/src/app/auth/sign-in.tsx` (email, password with toggle, forgot password, create account, continue as guest, session-expired notice).
3. **Forgot Password** — `mobile/src/app/auth/forgot-password.tsx` (email validation, neutral confirmation feedback).
4. **Password Reset** — `mobile/src/app/auth/reset-password.tsx` (recovery session handling, expired/invalid link states, new password + confirmation).
5. **Email Verification Instructions / Success / Error** — `mobile/src/app/auth/verify-email.tsx` and `mobile/src/app/auth/callback.tsx`.
6. **Citizen Profile Setup** — `mobile/src/app/account/profile.tsx` (full name, optional phone, locality, English + Krio-ready language selection).
7. **District Selection** — `mobile/src/app/account/district.tsx` (searchable 16 Sierra Leone districts from `src/data/districts.ts`, primary-source disclaimer).
8. **Commodity Preferences** — `mobile/src/app/account/commodities.tsx` (multi-select sample categories from `src/data/commodities.ts`, zero prices).
9. **Notification Preferences** — `mobile/src/app/account/notifications.tsx` (explains value first, requests OS permission only on explicit user action, handles denial gracefully).
10. **Account Creation Confirmation** — `mobile/src/app/account/complete.tsx`.
11. **Guest Access & Sign-In Prompts / Loading / Error** — `AccountGate.tsx`, `StatusCard.tsx`, `AuthScreen.tsx`, `InlineNotice.tsx`, and updated `(tabs)/profile.tsx` & `(tabs)/alerts.tsx`.
