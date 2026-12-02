# Authentication Setup Guide — Salone PriceWatch (Phase 2)

This guide documents how to configure **Supabase Auth**, **PostgreSQL citizen profiles**, **deep links**, and **environment variables** for the Salone PriceWatch mobile application.

---

## 1. Environment Variables (`mobile/.env`)

Copy `mobile/.env.example` to `mobile/.env` (`.env` is git-ignored and must never be committed):

```env
EXPO_PUBLIC_APP_ENV=development
EXPO_PUBLIC_API_BASE_URL=
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-sb_publishable-or-anon-key>
EXPO_PUBLIC_TERMS_URL=https://<your-domain>/terms
EXPO_PUBLIC_PRIVACY_URL=https://<your-domain>/privacy
```

### Client Security Rules (`mobile/src/config/env.ts`)
- Only public (`EXPO_PUBLIC_*`) client keys may be placed in the mobile app.
- `resolveSupabaseConfig()` rejects any key starting with `sb_secret_` or any JWT containing `"role": "service_role"`.
- Non-HTTPS URLs are rejected outside `__DEV__` local network development.
- When Supabase is not configured, the application continues to operate safely in **Guest Mode** for public browsing.

---

## 2. Supabase Dashboard Configuration Required (Before Production)

In your Supabase project dashboard (**Authentication → URL Configuration**):

1. **Site URL:** Set to your production web fallback or mobile app landing URL.
2. **Additional Redirect URLs:** Add both development and production deep-link callbacks matching `app.json` (`"scheme": "salonepricewatch"`):
   - `salonepricewatch://auth/callback` (Email verification callback)
   - `salonepricewatch://auth/reset-password` (Password recovery callback)
   - *(Development with Expo Go / Dev Client)* `exp://*/--/auth/callback` and `exp://*/--/auth/reset-password`
3. **Auth Flow Type:** PKCE flow is enabled (`flowType: 'pkce'` in `mobile/src/services/supabase/client.ts`).
4. **Email Templates:** Ensure confirmation and password-reset templates use PKCE confirmation links (`{{ .ConfirmationURL }}`).

> **Important:** Email verification and password recovery links have been unit-tested against mocked Supabase responses only. Live end-to-end verification requires provisioning the Supabase project and adding the redirect URLs above.

---

## 3. Planned Supabase PostgreSQL `profiles` Table & RLS Contract

The mobile account service (`mobile/src/services/account/accountService.ts`) expects a `public.profiles` table protected by Row Level Security (RLS):

- Columns readable/editable by the authenticated citizen (own row only, `auth.uid() = id`):
  - `id uuid primary key references auth.users(id) on delete cascade`
  - `full_name text`
  - `phone text`
  - `district_code text`
  - `locality text`
  - `language text default 'en'`
  - `commodity_ids text[] default '{}'`
  - `notify_official boolean default false`
  - `notify_price_updates boolean default false`
  - `notify_price_movements boolean default false`
  - `notify_district boolean default false`
  - `setup_completed_at timestamptz`
- **Role Assignment (Server-Side Only):** A database trigger on `auth.users` must assign the default `citizen` role on a server-controlled column or table. The mobile app **never** sends or trusts client-supplied roles (`toRow()` strips any injected `role` field).
