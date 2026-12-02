# Phase 7 Subscription & Preferences Specification — Salone PriceWatch

## 1. Commodity Subscriptions (`/notifications/subscriptions` & Commodity Detail)
- Authenticated citizens can follow/unfollow any essential commodity directly from **Commodity Detail** (`"Follow this commodity"` / `"Following — Manage Price Alerts"`) or from the **Commodity Subscriptions** manager (`/notifications/subscriptions`).
- Each subscription tracks `id`, `userId`, `commodityId`, `districtId`, `marketId`, `thresholdPercent`, `frequency`, `isActive`, `createdAt`, `updatedAt`, and `lastNotifiedAt`.
- Guests can browse all public prices and announcements freely; tapping a personalized subscription action prompts sign-in cleanly without blocking public browsing.

## 2. Notification Preferences (`/notifications/preferences`)
Organized into 5 clear groups:
- **A. Price Alerts:** Increases, decreases, significant changes (≥10%), new verified observations, and configurable percentage threshold (`5%`, `10%`, `15%`).
- **B. Government Announcements:** Proposed (labeled as proposals), Approved, Effective, Amendments & Withdrawals.
- **C. Location Preferences:** Select additional Sierra Leone districts from `DISTRICTS` (`src/data/districts.ts`); GPS is never requested automatically.
- **D. Delivery Preferences:** In-app notifications (always accessible even if push is denied), Push notifications, Frequency (`Immediately`, `Daily Summary`, `Weekly Summary`, `Disabled`), and contextual **Enable & Register Device Push** button.
- **E. Quiet Hours:** Optional 24-hour `HH:MM` start/end window supporting overnight spans (e.g. `22:00`–`07:00`) with validation and clear explanation that eligible notifications are queued rather than discarded.
