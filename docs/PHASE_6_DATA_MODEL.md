# Phase 6 Data Model & Backend Contract — Salone PriceWatch

No live Supabase tables or FastAPI backend endpoints were created yet (Supabase `Data Science` project creation awaits 1 free active slot on `luckykargbo`). Below is the exact relational schema and read-only citizen REST API contract that Phase 6 is built against.

---

## 1. Planned Supabase PostgreSQL Tables

- `public.issuing_authorities` (`id`, `name`, `short_name`, `website_url`, `is_verified_authority`, `created_at`, `updated_at`)
- `public.announcement_categories` (`id`, `name`, `slug`, `description`, `icon`, `sort_order`, `is_active`)
- `public.government_announcements` (`id`, `title`, `slug`, `summary`, `is_explanatory_summary`, `full_content`, `issuing_authority_id`, `category_id`, `reference_number`, `publication_date`, `approval_date`, `effective_date`, `expiry_date`, `withdrawal_date`, `status`, `geographic_scope_type`, `geographic_scope_label`, `source_url`, `source_document_url`, `verification_status`, `verified_at`, `is_featured`, `created_at`, `updated_at`)
- `public.announcement_commodities` (`id`, `announcement_id`, `commodity_id`, `commodity_name`, `specification`, `price`, `currency_code`, `unit`, `applicable_location`, `effective_date`)
- `public.announcement_geographic_scopes` (`id`, `announcement_id`, `district_id`, `market_id`, `area_label`)
- `public.announcement_sources` (`id`, `announcement_id`, `source_title`, `source_url`, `source_document_url`, `source_document_ref`, `publication_date`, `verification_status`, `verification_method`, `verified_by`, `verified_at`)
- `public.announcement_status_history` (`id`, `announcement_id`, `status`, `changed_at`, `note`, `source_ref`, `version_number`)

### Row Level Security (RLS) Policy Requirements
- `SELECT` on published announcements & supporting tables: allowed for `anon` and `authenticated` (public guest access).
- `INSERT`, `UPDATE`, `DELETE`: **denied** for `anon` and standard `authenticated` citizen roles; permitted only via authorized government administration roles enforced server-side in FastAPI.

---

## 2. Planned FastAPI Citizen Endpoints (Read-Only)

| Method & Path | Purpose | Mobile Consumer |
| --- | --- | --- |
| `GET /api/v1/announcements` | Returns active categories, chronological announcements, and `lastUpdatedAt` | `fetchAnnouncements()` |
| `GET /api/v1/announcements/{id}` | Returns full `GovernmentAnnouncement` record with commodities, scope, source & status history | `fetchAnnouncementById()` |
