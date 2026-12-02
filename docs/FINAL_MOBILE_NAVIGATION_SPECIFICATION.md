# Final Mobile Navigation Specification — Salone PriceWatch

## Primary Bottom Tabs (5 Core Destinations)
1. **Home** (`/(tabs)/home`) — National price overview & quick links
2. **Prices** (`/(tabs)/prices`) — Essential commodity catalogue
3. **Explore** (`/(tabs)/explore`) — Sierra Leone districts & markets
4. **Alerts** (`/(tabs)/alerts`) — Official government announcements & notifications
5. **Profile** (`/(tabs)/profile`) — **My Profile**, citizen account & settings

## Global Hamburger Menu (`AppDrawerMenu`)
Accessible from the left `menu-outline` button on every primary tab `AppHeader` (`accessibilityLabel="Open navigation menu"`). Supports smooth modal overlay, backdrop tap-to-close, safe areas, Android hardware back (`onRequestClose`), Dark/Light theme, and scrollable sections:
- **Account:** My Profile, Edit Profile, My Subscriptions
- **Explore:** Commodities, Price Intelligence, Price Forecasts, Explore Markets
- **Information:** Government Announcements, Notifications, About Salone PriceWatch (`/about`)
- **Preferences:** App Settings (`/settings`), Help & Support (`/help`), Privacy & Security (`/settings/privacy`)
- **Account Action:** Dynamic `Sign In` / `Sign Out` button

Every destination in the menu maps to a real, implemented route (zero dead links or blank screens).
