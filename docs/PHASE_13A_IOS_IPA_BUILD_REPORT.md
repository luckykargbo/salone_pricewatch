# Phase 13A — iOS IPA Build, Signing & App Store Readiness Report

**Date:** 2026-12-02  
**Project:** Salone PriceWatch (`sl.pricewatch.mobile`)  
**EAS Project:** `@lucky_ai_1/salone-pricewatch` (`6e61b95f-82f5-4488-9c80-1a674646e948`)  
**EAS URL:** https://expo.dev/accounts/lucky_ai_1/projects/salone-pricewatch  
**Scope:** iOS IPA ONLY (Android APK/AAB intentionally NOT started per Phase 13A instructions)

---

## 1. What Was Inspected & Corrected

1. **`mobile/app.json`:**
   - Verified App Name (`Salone PriceWatch`), iOS Bundle ID (`sl.pricewatch.mobile`), Version (`1.0.0`), Build Number (`1`), Deep Link Scheme (`salonepricewatch`), Icon, Splash Screen, and Safe Area support.
   - Added `"expo-notifications"` to `plugins` and `"UIBackgroundModes": ["remote-notification"]` to `ios.infoPlist` alongside `"ITSAppUsesNonExemptEncryption": false`.
   - Kept permissions minimal (no unnecessary Camera/Location permissions requested).
   - Linked EAS Project ID `6e61b95f-82f5-4488-9c80-1a674646e948` via `eas init --account lucky_ai_1`.
2. **`mobile/eas.json`:**
   - Configured `development` (`simulator: false`, internal), `preview` (`distribution: internal`), and `production` (`distribution: store`, `autoIncrement: true`, `EXPO_PUBLIC_APP_ENV: production`).

---

## 2. Verification Matrix (Honest Classification)

| Check / Deliverable | Status | Actual Observed Result |
|---|---|---|
| Mobile TypeScript (`npm.cmd run typecheck`) | **PASS** | `0 errors` |
| Mobile ESLint (`npm.cmd run lint`) | **PASS** | `0 errors` (18 pre-existing test-mock warnings) |
| Mobile Jest (`npm.cmd test`) | **PASS** | `22 / 22 suites, 182 / 182 tests passed` |
| Backend Pytest (`pytest -v`) | **PASS** | `20 / 20 tests passed` |
| Expo Config Validation (`expo config --type public`) | **PASS** | Valid config with `expo-notifications` & `expo-secure-store` |
| iOS Metro Bundle Export (`expo export --platform ios`) | **PASS** | `1,591 modules`, `4.4 MB` Hermes bundle |
| EAS Project Creation & Linking (`eas init`) | **PASS** | Linked `@lucky_ai_1/salone-pricewatch` (`6e61b95f-82f5-4488-9c80-1a674646e948`) |
| **EAS iOS Production IPA Build (`eas build --platform ios --profile production`)** | **BLOCKED** | Failed in non-interactive mode: *"Distribution Certificate is not validated for non-interactive builds. Credentials are not set up. Run this command again in interactive mode."* |
| **Apple Signing (Distribution Certificate & Provisioning Profile)** | **BLOCKED** | Requires interactive Apple Developer Program sign-in (Apple ID + 2FA) by project owner |
| **EAS Production Env Vars (`EXPO_PUBLIC_SUPABASE_URL`, etc.)** | **BLOCKED** | Not yet uploaded to EAS production environment |
| **TestFlight Distribution** | **BLOCKED** | Requires completed signed IPA + App Store Connect record |
| **Live SMTP Email Verification on iOS** | **BLOCKED** | Requires Custom SMTP credentials saved in Supabase Dashboard + physical iPhone test |
| **Physical iPhone Testing of Signed IPA** | **NOT RUN** | Pending signed IPA / TestFlight installation |
| **Android APK / AAB Build** | **NOT RUN** | Intentionally deferred to Phase 13B per instructions |

---

## 3. Exact Commands for Owner to Complete the Signed iOS IPA

Run these in your interactive terminal (PowerShell or CMD) inside `c:\Users\USER\Desktop\sdg\mobile`:

```powershell
# 1. Configure Production Environment Variables on EAS (replace with your live values)
npx.cmd -y eas-cli env:create --environment production --name EXPO_PUBLIC_SUPABASE_URL --value "https://elrxtaecahuiqndywdbh.supabase.co" --visibility plaintext
npx.cmd -y eas-cli env:create --environment production --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "sb_publishable_YKpoQJzXQlVqXuE5C7pQbA_kU56uHNa" --visibility plaintext
npx.cmd -y eas-cli env:create --environment production --name EXPO_PUBLIC_API_BASE_URL --value "https://your-deployed-fastapi-url" --visibility plaintext

# 2. Run Interactive iOS Production IPA Build (EAS will prompt for your paid Apple Developer Apple ID + 2FA
#    and automatically generate/store the iOS Distribution Certificate & Provisioning Profile on EAS servers)
npx.cmd -y eas-cli build --platform ios --profile production
```

*(Note: A paid **Apple Developer Program** account is required to generate an iOS Distribution Certificate, Provisioning Profile, and upload to TestFlight / App Store Connect. Never commit `.p12`, `.cer`, or `.mobileprovision` files to Git.)*

---

## 4. App Store Connect Readiness Pack

- **App Name:** Salone PriceWatch
- **Subtitle:** Sierra Leone Market Prices & Alerts
- **Primary Category:** Reference (Secondary: Finance / News)
- **Keywords:** `Sierra Leone, prices, rice, fuel, Freetown, market, cost of living, inflation, consumer, forecast`
- **Description:** Salone PriceWatch helps citizens across Sierra Leone check verified essential commodity prices, compare markets and districts, view official public price announcements, explore statistical price forecasts, report observed market prices, and submit public pricing complaints — even without creating an account.
- **Privacy Checklist (App Privacy Nutrition Labels):**
  - Contact Info (Email / optional phone) — linked to user only when registered or voluntarily provided on a complaint.
  - User Content (Price reports / complaints) — used strictly for platform functionality.
  - No third-party advertising trackers; no background GPS tracking.
- **Required Assets Before Submission:**
  - 1024x1024px PNG App Icon (no alpha channel) — verified present at `mobile/src/assets/images/icon.png`.
  - iPhone 6.7" and 6.5" screenshots (minimum 3 screenshots showing Home, Commodity Prices/Forecasts, and Public Complaints).
  - Support URL & Privacy Policy URL (placeholders currently set in `.env.example`; publish live HTTPS pages before App Store submission).
  - Age Rating: `4+` (no restricted content).
- **TestFlight Instructions:** Once the signed IPA build completes on EAS, run `npx.cmd -y eas-cli submit --platform ios --profile production` (only after your approval) or download the `.ipa` from Expo.dev and upload via Apple Transporter to invite internal/external TestFlight testers.
