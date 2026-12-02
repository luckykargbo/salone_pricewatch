# Salone PriceWatch — Sideloadly iPhone Installation Guide (Windows)

This guide explains how to install a real **Salone PriceWatch** `.ipa` onto your physical iPhone from Windows using **Sideloadly**.

---

## 1. Obtain the `.ipa` File

You have two ways to generate the `.ipa` depending on whether you have a **Free Apple ID** or a **Paid Apple Developer Program ($99/yr)** account:

- **Option A — Free Apple ID (Recommended for Sideloadly via GitHub Actions):**
  1. Push the `.github/workflows/ios-unsigned-ipa.yml` workflow to your GitHub repo (`luckykargbo/salone_pricewatch`).
  2. In GitHub -> **Settings -> Secrets and variables -> Actions -> New repository secret**, add:
     - Name: `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     - Value: your Supabase publishable key from `mobile/.env`
  3. Open GitHub -> **Actions -> Build Unsigned iOS IPA (Sideloadly Compatible) -> Run workflow**.
  4. Wait ~10–15 minutes for the macOS build to succeed, then download and unzip **`SalonePriceWatch-iOS-Unsigned-IPA`** to get **`SalonePriceWatch-unsigned.ipa`**.

- **Option B — Paid Apple Developer Account (via EAS Build):**
  1. In `c:\Users\USER\Desktop\sdg\mobile`, run:
     ```powershell
     npx.cmd -y eas-cli build --platform ios --profile preview
     ```
  2. Sign in with your paid Apple Developer Apple ID + 2FA when prompted.
  3. Download the `.ipa` from https://expo.dev/accounts/lucky_ai_1/projects/salone-pricewatch.

---

## 2. Install onto Your iPhone with Sideloadly (Windows)

1. **Install iTunes / Apple Devices** on Windows (from Apple's official non-Microsoft-Store installer if Sideloadly cannot detect your iPhone).
2. **Connect your iPhone** to your Windows PC via USB and tap **Trust This Computer** on your iPhone.
3. **Open Sideloadly** on Windows.
4. Confirm your iPhone appears in the **iDevice** dropdown.
5. Drag and drop **`SalonePriceWatch-unsigned.ipa`** (or click the **IPA** icon to select it).
6. Enter your **Apple ID** email in the **Apple account** box.
7. Click **Start** and enter your Apple ID password + 2FA code when prompted by Sideloadly.
8. Wait until Sideloadly displays **`Done.`**.

---

## 3. Trust Developer Profile & Enable Developer Mode (iOS 16+)

1. On your iPhone, open **Settings -> Privacy & Security -> Developer Mode** and turn it **ON** (your iPhone will restart once).
2. Open **Settings -> General -> VPN & Device Management**.
3. Tap your Apple ID under **Developer App** and tap **Trust**.
4. Return to your Home Screen and tap **Salone PriceWatch** to launch!

---

## 4. Important Free Apple ID Limitations & Troubleshooting

- **7-Day Re-Signing Limit:** Apps signed with a **free** Apple ID expire after **7 days** (Sideloadly's automatic Wi-Fi refresh can re-sign automatically when your PC and iPhone share Wi-Fi).
- **3-App Limit:** A free Apple ID can sign up to **3 sideloaded apps** simultaneously.
- **Push Notifications Entitlement Error:** Free Apple IDs do not support APNs remote push entitlements. If Sideloadly warns about entitlements, click **Advanced Options** in Sideloadly and ensure **Remove limitation on supported devices** / default sideload signing is enabled (or Sideloadly will automatically strip the push entitlement while keeping all in-app notifications working).
- **App Crashes Immediately on Open:** Verify `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` was set cleanly (never `PASTE_YOUR_ACTUAL_KEY_HERE`) and that Developer Mode is enabled on the iPhone.
