# Mobile Design System — Salone PriceWatch

All visual tokens are centralized under `mobile/src/theme/`. Components consume tokens exclusively via `useTheme()` — no hardcoded colour values are scattered across screens.

## 1. Colour System (`mobile/src/theme/colors.ts`)

Both **Light Theme** (default, prioritized in Phase 1) and **Dark Theme** foundations are defined with identical token keys.

| Token | Light Value | Dark Value | Intended Usage |
| --- | --- | --- | --- |
| `primary` | `#0F294A` | `#3B82F6` | Deep navy — primary brand authority, headings, primary CTAs, active tabs |
| `primaryLight` | `#1E4373` | `#60A5FA` | Secondary brand accents |
| `primaryDark` | `#091A31` | `#1D4ED8` | Pressed primary button states |
| `primarySoft` | `#EBF1F8` | `#172554` | Tinted cards, active tab pill, icon containers |
| `secondary` | `#0D7C7B` | `#2DD4BF` | Teal — analytical clarity, secondary badges, market markers |
| `accent` | `#C98A1A` | `#F59E0B` | Warm gold — highlights, important notices, featured analytics accents |
| `saloneGreen` / `saloneWhite` / `saloneBlue` | `#1EB53A` / `#FFFFFF` / `#0072C6` | `#22C55E` / `#F8FAFC` / `#38BDF8` | Subtle 3px civic header ribbon & logo crest referencing Sierra Leone |
| `background` | `#F7F9FC` | `#0B1320` | Screen canvas |
| `surface` | `#FFFFFF` | `#111C2E` | Cards, headers, inputs, bottom tab bar |
| `textPrimary` | `#111827` | `#F8FAFC` | Primary high-contrast body & heading text |
| `textSecondary` | `#475569` | `#CBD5E1` | Supporting copy and subtitles |
| `textMuted` | `#64748B` | `#94A3B8` | Captions, metadata, placeholders |
| `success` | `#15803D` | `#22C55E` | Verified data, favourable indicators |
| `warning` | `#B45309` | `#F59E0B` | Proposed notices, caution states |
| `danger` | `#B91C1C` | `#F87171` | Errors, critical alerts |

## 2. Typography Scale (`mobile/src/theme/typography.ts`)

| Variant | Font Size | Line Height | Weight |
| --- | --- | --- | --- |
| `display` | 32 | 40 | 800 (`extrabold`) |
| `h1` | 28 | 36 | 700 (`bold`) |
| `h2` | 24 | 32 | 700 (`bold`) |
| `h3` | 20 | 28 | 600 (`semibold`) |
| `subtitle` | 17 | 24 | 600 (`semibold`) |
| `body` | 15 | 22 | 400 (`regular`) |
| `bodyMedium` | 15 | 22 | 500 (`medium`) |
| `bodySmall` | 13 | 18 | 400 (`regular`) |
| `label` | 13 | 18 | 600 (`semibold`) |
| `caption` | 12 | 16 | 500 (`medium`) |
| `button` | 15 | 20 | 600 (`semibold`) |

## 3. Spacing, Layout, Radius & Shadows

- **Spacing (`spacing.ts`):** `xxs: 4`, `xs: 8`, `sm: 12`, `md: 16`, `lg: 20`, `xl: 24`, `2xl: 32`, `3xl: 40`, `4xl: 48`.
- **Layout (`spacing.ts`):** `screenPaddingHorizontal: 20`, `screenPaddingVertical: 16`, `cardPadding: 16`, `minTouchTarget: 44`, `maxContentWidth: 640` (ensures clean tablet & large-phone proportions).
- **Border Radii (`radius.ts`):** `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 20`, `2xl: 24`, `full: 9999`.
- **Shadows (`shadows.ts`):** Platform-adaptive `none`, `sm`, `md`, `lg` (iOS `shadow*` + Android `elevation`).

## 4. Reusable Component Library (`mobile/src/components/`)

All 14 required Phase 1 primitives plus brand & placeholder helpers are implemented and exported from `mobile/src/components/index.ts`:

- `PrimaryButton`, `SecondaryButton`, `IconButton`
- `AppHeader`, `ScreenContainer`, `AppCard`, `SectionHeader`, `Divider`
- `LoadingIndicator`, `EmptyState`, `ErrorState`, `Badge`, `SearchInput`
- `BottomNavigationItem`
- `SalonePriceWatchLogo`, `OnboardingIllustration`, `PlaceholderSectionView`

## 5. Accessibility Conventions

- Minimum 44×44pt interactive targets (`layout.minTouchTarget`).
- Explicit `accessibilityRole`, `accessibilityLabel`, `accessibilityHint`, and `accessibilityState` on interactive controls, tabs, and headers.
- System font scaling preserved (no `allowFontScaling={false}` overrides).
- Semantic meaning communicated via icons + text labels in addition to colour.
