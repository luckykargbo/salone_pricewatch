# Final Database Architecture — Salone PriceWatch

**Database:** Supabase PostgreSQL (Project `Data Science`, ID `elrxtaecahuiqndywdbh`, Region `eu-west-1`)  
**Security Verification:** `get_advisors(type="security")` -> **0 lints** across all 17 tables.

## Table Inventory (17 Tables, All RLS-Enabled)

1. **Reference & Geography:** `districts`, `markets`, `commodity_categories`, `commodities` (public read-only).
2. **Citizen Accounts:** `citizen_profiles`, `citizen_followed_commodities` (strict `(select auth.uid()) = user_id` RLS + `handle_new_citizen_user` trigger).
3. **Market Observations:** `price_observations` (public read for verified observations; strict provenance fields).
4. **Government Announcements:** `government_announcements`, `announcement_attachments` (public read-only, separate from market prices).
5. **Notifications & Subscriptions:** `citizen_notifications`, `notification_preferences`, `commodity_alert_subscriptions`, `device_push_tokens` (owner-scoped RLS).
6. **Phase 8 Forecasting:** `forecast_models`, `forecast_runs`, `price_forecasts`, `forecast_evaluations` (public read-only; zero client write policies).
