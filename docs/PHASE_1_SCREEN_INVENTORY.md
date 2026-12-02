# Phase 1 Screen Inventory — Salone PriceWatch

This document records every screen implemented in **Phase 1** of the **Salone PriceWatch** citizen mobile application (`mobile/src/app/`).

## 1. Entry, Onboarding & Access Flow

| # | Screen | Route (`mobile/src/app/...`) | Status | Purpose & Behaviour |
| --- | --- | --- | --- | --- |
| 1 | **Splash Screen** | `index.tsx` | Implemented | Displays the Salone PriceWatch emblem, name, and brand statement (*"Know the price. Understand the change. Stay informed."*) on deep navy `#0F294A`. Immediately routes without fake loading delays once persistent onboarding state hydrates from AsyncStorage: to `/onboarding` (first launch), `/(tabs)/home` (returning guest), or `/welcome` (onboarding complete, mode unselected). |
| 2 | **Onboarding Experience** | `onboarding/index.tsx` | Implemented | 3-slide horizontal pager (`FlatList` with `pagingEnabled`) covering: (1) *Know What Things Cost*, (2) *Never Miss Important Updates*, (3) *Understand Price Changes*. Includes original SVG illustrations (no fabricated prices), `Skip`, `Back`, `Next`, `Get Started`, interactive page indicators, safe-area support, and AsyncStorage persistence. |
| 3 | **Welcome Screen** | `welcome/index.tsx` | Implemented | Displays Salone PriceWatch branding, public-access explanation, permanent **Continue as Guest** action (enters `/(tabs)/home`), and **Sign In** / **Create Account** buttons navigating to Phase 1 authentication placeholders. |
| 4 | **Sign In (Placeholder)** | `auth/sign-in.tsx` | Implemented (Placeholder) | Clearly labeled future authentication destination explaining Supabase Auth & FastAPI integration in upcoming phases. Contains no fake login form; offers **Continue as Guest** and **Back to Welcome**. |
| 5 | **Create Account (Placeholder)** | `auth/create-account.tsx` | Implemented (Placeholder) | Clearly labeled future registration destination explaining upcoming citizen account capabilities. Contains no fake registration flow; offers **Continue as Guest** and **Back to Welcome**. |

## 2. Main Bottom Tab Navigation (`(tabs)/_layout.tsx`)

| # | Tab | Route (`mobile/src/app/...`) | Status | Future Purpose Communicated |
| --- | --- | --- | --- | --- |
| 6 | **Home** | `(tabs)/home.tsx` | Implemented (Placeholder) | National price overview — official announcements, key price movements, and quick comparison shortcuts (no fabricated statistics). |
| 7 | **Prices** | `(tabs)/prices.tsx` | Implemented (Placeholder) | Essential commodity browsing — search input with honest empty state explaining backend catalogue connection in future phases (no invented prices). |
| 8 | **Explore** | `(tabs)/explore.tsx` | Implemented (Placeholder) | Geographic exploration across Sierra Leone provinces, districts, towns, and verified markets (no invented coordinates). |
| 9 | **Alerts** | `(tabs)/alerts.tsx` | Implemented (Placeholder) | Official government announcements and personalized price notifications (no fabricated announcements). |
| 10 | **Profile** | `(tabs)/profile.tsx` | Implemented (Placeholder) | Citizen account & preferences, Guest Mode indicator, links to Auth placeholders, Light/Dark theme foundation toggle, and Replay Onboarding control. |

## 3. Navigation Transitions & Platform Behaviour

- **Root Stack (`_layout.tsx`):** Fade transitions between Splash, Onboarding, Welcome, and Tabs; slide-from-right transitions for Authentication placeholders.
- **Android Back Behaviour:** `backBehavior="initialRoute"` on the tab navigator returns users predictably to `Home` before exiting; stack screens pop cleanly via header back buttons and hardware back gestures.
- **iOS Behaviour:** Safe-area insets respected across notched/Dynamic Island devices and bottom home indicators.
