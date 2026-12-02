import { Href, ImperativeRouter } from 'expo-router';

/** Screens a sign-in may return to. Anything else (e.g. from a crafted link) is ignored. */
const RETURN_TARGETS = [
  '/account/profile',
  '/account/district',
  '/account/commodities',
  '/account/notifications',
] as const;

export type ReturnTarget = (typeof RETURN_TARGETS)[number];

export function parseReturnTo(value: string | string[] | undefined): ReturnTarget | null {
  return RETURN_TARGETS.find((target) => target === value) ?? null;
}

/** Clears the auth screens from history and lands on the public Home tab. */
export function resetToHome(router: ImperativeRouter): void {
  if (router.canDismiss()) router.dismissAll();
  router.replace('/(tabs)/home');
}

/** Opens a screen directly above Home, so Back always leads somewhere public. */
export function openAboveHome(router: ImperativeRouter, href: Href): void {
  resetToHome(router);
  router.push(href);
}

export function finishSignIn(router: ImperativeRouter, returnTo: ReturnTarget | null): void {
  if (returnTo) openAboveHome(router, returnTo);
  else resetToHome(router);
}

export function startAccountSetup(router: ImperativeRouter): void {
  openAboveHome(router, { pathname: '/account/profile', params: { flow: 'setup' } });
}

/** Back, or Home when the screen was opened from a link and has no history. */
export function goBack(router: ImperativeRouter): void {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/home');
}
