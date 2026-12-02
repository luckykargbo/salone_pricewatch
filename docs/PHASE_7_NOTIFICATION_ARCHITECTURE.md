# Phase 7 Notification Architecture — Salone PriceWatch

## 1. Notification Categories
- `COMMODITY_PRICE_ALERT` — New verified observation or qualifying price alert for a subscribed commodity.
- `PRICE_MOVEMENT_ALERT` — Significant verified percentage change (≥ user threshold or ≥10% significant threshold) on comparable units.
- `GOVERNMENT_ANNOUNCEMENT` — Verified official notices (`PROPOSED`, `APPROVED`, `EFFECTIVE`, amendments, withdrawals), always displaying explicit status.
- `MARKET_DISTRICT_UPDATE` — Updates scoped to selected Sierra Leone districts or observed markets.
- `SYSTEM` — Service availability and maintenance notices only (never advertising).

## 2. Server-Side Delivery & Deduplication Architecture (Planned FastAPI + Supabase)
The mobile client **never** independently declares official price alerts. The backend pipeline executes:
1. Validate genuine verified observation or verified announcement event.
2. Query active `commodity_subscriptions`, `location_subscriptions`, and `notification_preferences`.
3. Evaluate unit-safe percentage threshold (`evaluatePriceAlertQualification`) and frequency rules (`IMMEDIATELY`, `DAILY_SUMMARY`, `WEEKLY_SUMMARY`, `DISABLED`).
4. Check `notification_events` / `eventKey` to prevent duplicate alerts for the same underlying event.
5. Check user `quiet_hours_start`/`quiet_hours_end` (`isWithinQuietHours`): during quiet hours, queue non-urgent push notifications for later delivery rather than discarding them.
6. Persist in-app record in `public.notifications`, deliver Expo push notification to active `public.push_devices`, and record status/retries in `public.notification_delivery_logs`.

## 3. Planned Supabase Tables & RLS
- `public.notifications` (RLS: `auth.uid() = user_id` or public system notices)
- `public.notification_preferences` (RLS: own row only)
- `public.commodity_subscriptions` (RLS: own rows only, unique `(user_id, commodity_id)`)
- `public.location_subscriptions` (RLS: own rows only)
- `public.push_devices` (RLS: own rows only — public users cannot register tokens for another user)
- `public.notification_delivery_logs` & `public.notification_events` (service-side write only)

## 4. Safe Tap Navigation (`resolveNotificationRoute`)
- `PRICE_MOVEMENT_ALERT` → `/prices/intelligence?commodityId=<id>`
- `COMMODITY_PRICE_ALERT` / `MARKET_DISTRICT_UPDATE` → `/prices/<id>`
- `GOVERNMENT_ANNOUNCEMENT` → `/announcements/<id>`
- Missing/invalid entity fallback → safe public tab (`/(tabs)/alerts`, `/(tabs)/prices`, or `/(tabs)/home`).
