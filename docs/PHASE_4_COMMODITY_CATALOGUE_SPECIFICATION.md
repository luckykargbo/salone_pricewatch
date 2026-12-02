# Phase 4 Commodity Catalogue Specification — Salone PriceWatch

**Screens Implemented:**
1. **Essential Commodities Catalogue** — `mobile/src/app/(tabs)/prices.tsx` (`CommodityCatalogueView`)
2. **Commodity Detail** — `mobile/src/app/prices/[commodityId].tsx` (`CommodityDetailView`)

---

## 1. Expandable Category System (12 Categories)

Defined in `mobile/src/data/commodityCatalogue.ts` (application-level catalogue categories, not an official government classification):

1. Food and Agriculture (`food-agriculture`)
2. Grains and Cereals (`grains-cereals`)
3. Rice and Staple Foods (`rice-staples`)
4. Meat, Fish and Poultry (`meat-fish-poultry`)
5. Vegetables and Fruits (`vegetables-fruits`)
6. Cooking Oil and Food Ingredients (`cooking-oil-ingredients`)
7. Fuel and Energy (`fuel-energy`)
8. Construction Materials (`construction-materials`)
9. Household Essentials (`household-essentials`)
10. Personal Care and Hygiene (`personal-care-hygiene`)
11. Transportation Essentials (`transportation-essentials`)
12. Other Essential Goods (`other-essential-goods`)

Each category carries `id`, `name`, `slug`, `description`, `icon`, `imageUrl`, `sortOrder`, `isActive`, `createdAt`, `updatedAt`, and dynamic runtime commodity counts.

---

## 2. Catalogue Features (`CommodityCatalogueView`)

- **Search:** Case-insensitive search matching commodity `name`, `alternativeNames` (including Sierra Leonean/Krio terms such as *bonga*, *yabas*, *pamain*, *granat*, *pms*, *ago*, *zinc*), `description`, `specification`, and category `name`. Client-side filtering avoids unnecessary network calls on every keystroke.
- **Category Chips (`CategoryChipBar`):** Horizontally scrollable chips for `All` plus all 12 categories with counts; integrates directly with Phase 3 Home Dashboard category shortcut parameters (`category`).
- **Filters & Sorting (`FilterSortBar`):**
  - Filters: Category, Verified observations only, Price data available, and District coverage (all 16 Sierra Leone districts from `src/data/districts.ts`).
  - Sorting: Alphabetical A–Z, Alphabetical Z–A, Most recently updated, Highest available price, Lowest available price.
  - **Unit Compatibility Safeguard:** `hasComparablePriceUnits()` checks that all priced items share the exact same unit before sorting by price; otherwise, the UI refuses incompatible comparison, falls back to alphabetical order, and displays a clear warning notice.
  - Includes a **Clear all** action.
- **Commodity Cards (`CommodityCard`):** Clearly distinguishes `Verified Market Price`, `Unverified Observation`, and `No Price Data` (`"Price information not available yet."`). Never displays fabricated prices.

---

## 3. Commodity Detail Screen (`CommodityDetailView` — `/prices/[commodityId]`)

- **A. Commodity Header:** Name, category badge, icon, ID, standard unit, description, and specification.
- **B. Current Observed Market Price:** Latest verified observation (SLE / NLe, unit, market, district, observation date, source, verification badge) or honest empty state (`"Price information not available yet."`). Never presents a single market observation as a national fixed price.
- **C. Market & District Comparison:** Lists observations across markets/districts, strictly filtering via `canCompareObservations()` so only identical `unit` + `specification` records are compared. Displays a notice when incompatible records are excluded, or an honest empty state when insufficient data exists.
- **D. Price History Preview:** Daily / Weekly / Monthly tabs showing genuine historical observations only (or honest unavailable state pointing to Phase 5 full historical analytics).
- **E. Price Information & Transparency:** Explains what the figure represents and displays the mandatory disclaimer: *"Market prices may vary by location, product quality, quantity and date of observation."*
- **F. Related Commodities:** Lists active commodities from the same category and navigates to `/prices/[commodityId]`.

---

## 4. Offline & Cache Behaviour

- `commodityService.ts` caches successful backend catalogue responses in AsyncStorage (`@salone_pricewatch/catalogue_cache_v1`) with a `cachedAt` timestamp.
- When offline or on network failure, cached catalogue data is displayed with `CacheNoticeBanner` clearly stating **offline / cached**, the last successful update date, and that cached prices are **not live**.
