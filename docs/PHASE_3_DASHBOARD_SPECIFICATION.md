# Phase 3 Dashboard Specification — Salone PriceWatch

**Screen:** Citizen Home Dashboard (`mobile/src/app/(tabs)/home.tsx`)  
**Presentation Container:** `mobile/src/features/home/components/HomeDashboardView.tsx`  
**Audience:** Ordinary citizens across all 16 districts of Sierra Leone (Guest & Authenticated).

---

## 1. Visual Hierarchy & Implemented Sections (A–I)

| Section | Component | Behaviour & Data Integrity Rules |
| --- | --- | --- |
| **A. Personalized Welcome Header** | `WelcomeHeader.tsx` | Displays time-of-day greeting (`Good morning!`, `Good afternoon!`, `Good evening!`), authenticated user's first name when signed in (`Welcome back, <FirstName>`) or guest greeting (`Welcome to Salone PriceWatch` + `Guest` badge), active district context, and notification bell button with unread badge only when unread count > 0. |
| **B. District & Location Selector** | `DistrictSelector.tsx` | Shows currently selected district (or `All Districts (National)`). Opens a searchable modal over all 16 Sierra Leone districts (`DISTRICTS` grouped by `PROVINCES` from `src/data/districts.ts`). Persists selection in AsyncStorage for guests and syncs to `account.save({ districtCode })` when Phase 2 `AccountProvider` is mounted. Never requests GPS permissions automatically. |
| **C. National Price Overview** | `NationalOverviewGrid.tsx` | Responsive 2×2 metric grid: **Commodities monitored**, **Verified observations**, **Rising prices**, **Falling prices**. Renders real figures only when non-null; shows `—` and `Awaiting data` when backend data is not yet available. |
| **D. Essential Commodity Quick Access** | `CategoryShortcuts.tsx` | Horizontal shortcut cards for all 5 essential categories: **Food and agriculture**, **Fuel and energy**, **Construction materials**, **Household essentials**, and **Other essential goods**. Tapping navigates to `/(tabs)/prices` with `{ category, categoryName }` query params. |
| **E. Latest Market Price Updates** | `LatestMarketPricesSection.tsx` | Displays commodity name, price formatted in `NLe` (`SLE`), unit, market, district, observation date, source, explicit `Verified` vs `Unverified` badge, and optional valid movement %. Shows an honest empty state when no genuine market observations exist. Includes working **View All** -> `/(tabs)/prices`. |
| **F. Price Movement Highlights** | `PriceMovementSection.tsx` | Displays commodity, previous price → current price, unit, percentage change, and comparison period. `calculateSafePercentageChange` strictly rejects incompatible units or zero/negative base prices. Shows **Insufficient historical data** when comparison records are absent. |
| **G. Official Government Announcements** | `OfficialAnnouncementsSection.tsx` | Displays title, issuing authority, announcement date, effective date (if any), and explicit status badges: `Proposed (Not Approved)`, `Approved`, `Effective`, `Archived`. Never conflates proposed changes with approved/effective prices. Includes **View All** -> `/(tabs)/alerts`. |
| **H. Important Price Alerts** | `ImportantUpdatesSection.tsx` | Displays citizen updates/alerts when notification delivery is connected, or a clean empty state explaining upcoming notification integration. Includes **View All** -> `/(tabs)/alerts`. |
| **I. Data Coverage & Freshness** | `DataCoverageCard.tsx` | Displays districts with observations vs 16 national districts, last successful update timestamp, freshness status, and an explicit disclaimer that national coverage expands as verified observations become available and that observed prices, official announcements, and forecasts are always kept separate. |

---

## 2. Backend & Phase 2 Integration Contract

- **Repository Interface:** `DashboardRepository` in `mobile/src/services/dashboard/dashboardService.ts`.
- **Planned Endpoint:** `GET ${EXPO_PUBLIC_API_BASE_URL}/api/v1/dashboard/home?district=<districtCode>`
- **Current Unconnected Behaviour:** When `EXPO_PUBLIC_API_BASE_URL` is unset, `fetchHomeDashboard` returns `createUnconnectedDashboardData(districtCode)` with `isBackendConnected: false`, `null` overview metrics, and empty arrays — zero fabricated API responses.
- **Phase 2 Collaboration (`useCitizenContext.ts`):** Safely reads `useAuth()` and `useAccount()` when `AuthProvider` and `AccountProvider` are mounted in `app/_layout.tsx`, and falls back cleanly to Guest Mode while Phase 2 layout wiring is in progress.
