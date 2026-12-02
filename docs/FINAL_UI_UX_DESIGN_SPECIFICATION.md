# Final UI/UX Design Specification — Salone PriceWatch

## Brand Foundation
- **Name:** Salone PriceWatch
- **Slogan:** *"Know the price. Understand the change. Stay informed."*
- **Palette:** Deep Navy (`#0F294A`), Teal (`#0D7C7B`), Warm Gold (`#C98A1A`), Neutral Canvas (`#F5F7FA` light / `#0B1220` dark), Charcoal Text (`#1E293B`).
- **Civic Accent Bar:** Subtle 3px Sierra Leone green-white-blue accent strip on `AppHeader`.

## Typography, Spacing & Components
- Standardized scale in `mobile/src/theme/` (`h1`..`h3`, `titleMedium`, `subtitle`, `body`, `bodyMedium`, `bodySmall`, `caption`, `overline`, `button`).
- Minimum touch target `>= 44pt` (`layout.minTouchTarget`).
- Consistent card variants (`elevated`, `outlined`, `tinted`), `EmptyState`, `ErrorState`, `LoadingIndicator`, `InlineNotice`, and `Badge` across all 29 screens.
- Charts (`PriceTrendChart`, `ForecastChart`) strictly separate **solid Observed Market Price** lines from **dashed Statistical Forecast** lines and **shaded 95% Uncertainty Bands**.
- Full Light Mode, Dark Mode, and System Default theme parity persisted via `App Settings`.
