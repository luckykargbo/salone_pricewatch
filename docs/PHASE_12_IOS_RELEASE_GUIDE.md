# Phase 12 — iOS IPA Release Guide

## Configuration Verified (`mobile/app.json` & `mobile/eas.json`)
- **Bundle Identifier:** `sl.pricewatch.mobile`
- **Version / Build Number:** `1.0.0` / `buildNumber: "1"`
- **Export Compliance:** `ITSAppUsesNonExemptEncryption: false`
- **Bundle Export Status:** **PASS** (`npx.cmd expo export --platform ios` -> `1,591 modules`, `4.4 MB`)

## Build Commands (EAS)
```powershell
cd c:\Users\USER\Desktop\sdg\mobile
npx.cmd eas login
# iOS Development Client:
npx.cmd eas build --profile development --platform ios
# App Store Production IPA:
npx.cmd eas build --profile production --platform ios
```

## Remaining External Prerequisites
- **Paid Apple Developer Program** membership ($99/year).
- **App Store Connect** app record, distribution certificate, and provisioning profile (managed securely via `eas credentials`, never committed to Git).
- **APNs Key** for production iOS push notifications.
- **Signed IPA Status:** **BLOCKED** until owner signs in with an Apple Developer account and runs `eas build`.
