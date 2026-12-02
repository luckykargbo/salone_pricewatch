# Phase 12 — Android APK / AAB Release Guide

## Configuration Verified (`mobile/app.json` & `mobile/eas.json`)
- **Package ID:** `sl.pricewatch.mobile`
- **Version / Version Code:** `1.0.0` / `versionCode: 1`
- **Deep Link Scheme:** `salonepricewatch`
- **Bundle Export Status:** **PASS** (`npx.cmd expo export --platform android` -> `1,588 modules`, `4.4 MB`)

## Build Commands (EAS)
```powershell
cd c:\Users\USER\Desktop\sdg\mobile
npx.cmd eas login
# Internal installable APK for Android testing:
npx.cmd eas build --profile preview --platform android
# Google Play production AAB:
npx.cmd eas build --profile production --platform android
```

## Remaining External Prerequisites
- **Google Play Console** account & app listing setup.
- **EAS Android Keystore** (managed securely via `eas credentials`, never committed to Git).
- **Firebase Cloud Messaging (FCM)** credentials for production push notifications.
- **Build Artifact Status:** **BLOCKED** until owner runs `eas build` with EAS credentials (no fake APK/AAB claimed).
