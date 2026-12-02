# Phase 4 Data Model & Backend Contract — Salone PriceWatch

No Supabase database tables or FastAPI endpoints were created in the workspace yet (Supabase project provisioning is pending freeing 1 active free slot on `luckykargbo`). Below is the exact relational schema and REST API contract that `mobile/src/types/commodities.ts` and `mobile/src/services/commodities/commodityService.ts` are built against.

---

## 1. Planned Supabase PostgreSQL Tables

### `public.commodity_categories`
```sql
create table public.commodity_categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  icon text not null,
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_commodity_categories_active_sort
  on public.commodity_categories (is_active, sort_order);
```

### `public.commodities`
```sql
create table public.commodities (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  category_id text not null references public.commodity_categories(id),
  image_url text,
  alternative_names text[] not null default '{}',
  specification text not null,
  unit_of_measure text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_commodities_category_active
  on public.commodities (category_id, is_active);
create index idx_commodities_name
  on public.commodities (name);
```

### Strict Classification Separation
Market observations (`public.market_price_observations`), official government price announcements (`public.government_announcements`), and ML price forecasts (`public.price_forecasts`) **must remain separate tables** so observed market prices, government notices, and predictions are never merged into a single generic price field.

---

## 2. Planned FastAPI Endpoints Consumed by Phase 4

| Method & Path | Purpose | Mobile Consumer |
| --- | --- | --- |
| `GET /api/v1/commodities` | Returns active `categories`, `items` (with optional `latestVerifiedObservation`, `latestObservation`, `districtsCovered`, `movementPercent`), and `lastUpdatedAt` | `fetchCommodityCatalogue()` |
| `GET /api/v1/commodities/{commodity_id}` | Returns `CommodityDetailRecord` (`commodity`, `category`, `latestVerifiedObservation`, `observations`, `historicalObservations`, `relatedCommodities`) | `fetchCommodityDetail()` |

## 3. Security & Data Integrity Safeguards
- Public read-only catalogue endpoints require no citizen authentication (guest browsing remains open).
- Write operations (creating/updating categories, commodities, or verifying observations) must be restricted to authorized backend/government roles via FastAPI + Supabase RLS — never exposed to mobile clients.
- Zero Supabase `service_role` keys exist in the mobile app.
