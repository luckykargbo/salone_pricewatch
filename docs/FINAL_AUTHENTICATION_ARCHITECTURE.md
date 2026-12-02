# Final Authentication Architecture — Salone PriceWatch

- **Provider:** Supabase Auth (PKCE flow, `detectSessionInUrl: false` for React Native).
- **Token Storage:** `expo-secure-store` (encrypted OS Keystore / Keychain; never AsyncStorage).
- **Deep Links:** Scheme `salonepricewatch://` (`salonepricewatch://auth/callback`, `salonepricewatch://auth/reset-password`).
- **Guest Mode:** Citizens can browse Home, Commodities, Price Intelligence, Forecasts, Explore Markets, and Official Announcements without registering.
- **Role Protection:** Citizen profiles cannot self-assign admin or verifier roles; RLS policies and backend endpoints enforce strict boundaries.
- **Account Deletion:** Explicit confirmation checkbox on `/settings/privacy` routes citizens to an authorized review process so public audit records are preserved.
