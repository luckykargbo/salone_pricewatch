export type AccessMode = 'guest' | 'unselected';

export type AuthStatus =
  | 'initializing'
  | 'guest'
  | 'unauthenticated'
  | 'verification-pending'
  | 'password-recovery'
  | 'authenticated';

export type BadgeVariant = 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

export type TabRouteName = 'home' | 'prices' | 'explore' | 'alerts' | 'profile';
