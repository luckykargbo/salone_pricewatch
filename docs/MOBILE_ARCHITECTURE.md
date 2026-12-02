# Mobile Application Architecture — Salone PriceWatch

## 1. Technology Stack (Phase 1)

| Layer | Technology | Installed Version |
| --- | --- | --- |
| Mobile Framework | React Native + Expo | `react-native@0.88.1`, `expo@~58.1.0` |
| Language | TypeScript (strict mode) | `typescript@~6.0.3` |
| Navigation | Expo Router (file-based, typed routes) | `expo-router@~58.0.33` |
| Safe Areas & Screens | `react-native-safe-area-context`, `react-native-screens` | `~5.11.1`, `~4.30.1` |
| Local Persistence | `@react-native-async-storage/async-storage` | `2.2.0` |
| Vector Graphics & Icons | `react-native-svg`, `@expo/vector-icons` | `15.16.0`, `^15.0.2` |
| Splash & Deep Linking | `expo-splash-screen`, `expo-linking`, `expo-constants` | `~58.0.15`, `~58.0.17`, `~58.0.16` |
| Testing | Jest + `jest-expo` + `@react-native/jest-preset` | Configured in `mobile/jest.config.js` |

## 2. Repository & Source Structure

```text
c:\Users\USER\Desktop\sdg\
├── .gitignore
├── docs/
│   ├── DEVELOPMENT_SETUP.md
│   ├── MOBILE_ARCHITECTURE.md
│   ├── MOBILE_DESIGN_SYSTEM.md
│   ├── PHASE_1_IMPLEMENTATION_REPORT.md
│   └── PHASE_1_SCREEN_INVENTORY.md
└── mobile/
    ├── app.json                    # Expo config (Salone PriceWatch, sl.pricewatch.mobile)
    ├── eas.json                    # EAS Build profiles (development, preview APK, production)
    ├── .env.example                # Environment variable template (no secrets)
    ├── jest.config.js
    ├── package.json
    ├── tsconfig.json               # Strict TS + @/* path alias
    └── src/
        ├── app/                    # Expo Router routes
        │   ├── _layout.tsx         # Root providers + Stack navigator
        │   ├── index.tsx           # Splash screen + initial route resolver
        │   ├── onboarding/index.tsx
        │   ├── welcome/index.tsx
        │   ├── auth/
        │   │   ├── sign-in.tsx
        │   │   └── create-account.tsx
        │   └── (tabs)/
        │       ├── _layout.tsx     # 5-tab custom accessible bottom bar
        │       ├── home.tsx
        │       ├── prices.tsx
        │       ├── explore.tsx
        │       ├── alerts.tsx
        │       └── profile.tsx
        ├── assets/images/          # Branded PNG icons & splash assets
        ├── components/
        │   ├── branding/           # SalonePriceWatchLogo, OnboardingIllustrations
        │   ├── common/             # 13 reusable UI primitives + PlaceholderSectionView
        │   ├── navigation/         # BottomNavigationItem
        │   └── index.ts
        ├── constants/app.ts        # App identity, storage keys, slides, tab metadata
        ├── stores/appStore.tsx     # Onboarding & guest access hydration context
        ├── theme/                  # Centralized colors, typography, spacing, radius, shadows
        ├── types/index.ts          # Shared TypeScript domain types
        ├── utils/storage.ts        # AsyncStorage persistence helpers
        └── __tests__/              # Unit tests for persistence & design system
```

## 3. Application Identifiers & Build Readiness

- **App Name:** `Salone PriceWatch`
- **Slug:** `salone-pricewatch`
- **URL Scheme:** `salonepricewatch`
- **Reverse-Domain Identifier (Android `package` & iOS `bundleIdentifier`):** `sl.pricewatch.mobile` *(documented placeholder — confirm final official domain before store submission).*
- **EAS Build Profiles (`mobile/eas.json`):** `development` (dev client APK/simulator), `preview` (internal Android APK), and `production` (Android AAB / iOS store build).

## 4. Extensibility for Future Phases

- **Backend Integration (Future Phases):** A typed service layer (`src/services/`) and feature modules (`src/features/`) will plug directly into the Python FastAPI backend and Supabase PostgreSQL database without refactoring the navigation or design system.
- **Government Web Dashboard Compatibility:** No administrative dashboard code exists in the mobile app; future role-based access and government endpoints will remain strictly server-enforced.
