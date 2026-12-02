# Phase 7 Security & Privacy — Salone PriceWatch

1. **User Control:** Citizens can disable push notifications, modify alert thresholds/frequencies, configure quiet hours, unsubscribe from any commodity, and dismiss notifications at any time.
2. **Account Isolation:** Local subscription and preference storage is scoped per `userId`, and planned Supabase tables enforce Row Level Security (`auth.uid() = user_id`) so no user can read another user's private notifications or register push tokens for another account.
3. **Minimal Lock-Screen Payloads:** Push notification payloads should contain only non-sensitive alert summaries (commodity/status title) and opaque entity IDs — no personal details or auth tokens.
4. **Data Integrity:** Unverified market observations (`isVerified = false`) are rejected by `evaluatePriceAlertQualification()`, and proposed government announcements are never represented as approved or effective decisions.
5. **No Client Secrets:** Zero FCM, APNs, Expo access tokens, or Supabase `service_role` credentials exist in the mobile codebase.
