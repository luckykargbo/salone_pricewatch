/**
 * Public client configuration. EXPO_PUBLIC_* values are embedded in the app bundle, so nothing
 * secret may ever be read here. Each variable must be referenced statically for Expo to inline it.
 */
export interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

/** True for `sb_secret_` keys and legacy JWT keys carrying the `service_role` claim. */
export function isPrivilegedSupabaseKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')));
    return claims?.role === 'service_role';
  } catch {
    return false;
  }
}

function isAllowedSupabaseUrl(url: string): boolean {
  if (/^https:\/\/[^\s/]+/i.test(url)) return true;
  // Plain HTTP is only tolerated for a local Supabase stack during development.
  return (
    __DEV__ &&
    /^http:\/\/(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2})(:\d+)?\/?$/i.test(url)
  );
}

/** Returns null when Supabase is not (safely) configured; the app then runs in guest mode. */
export function resolveSupabaseConfig(
  url: string | undefined,
  publishableKey: string | undefined,
): SupabaseConfig | null {
  const trimmedUrl = url?.trim() ?? '';
  const trimmedKey = publishableKey?.trim() ?? '';
  if (!trimmedUrl || !trimmedKey) return null;
  if (!isAllowedSupabaseUrl(trimmedUrl) || isPrivilegedSupabaseKey(trimmedKey)) return null;
  return { url: trimmedUrl, publishableKey: trimmedKey };
}

export const supabaseConfig = resolveSupabaseConfig(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export const legalLinks = {
  terms: process.env.EXPO_PUBLIC_TERMS_URL?.trim() || null,
  privacy: process.env.EXPO_PUBLIC_PRIVACY_URL?.trim() || null,
};
