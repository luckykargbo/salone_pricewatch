import * as Crypto from 'expo-crypto';

/**
 * Supabase's PKCE flow needs WebCrypto. Without it, auth-js silently falls back to Math.random()
 * and an unhashed ("plain") code challenge, so the missing pieces are supplied by expo-crypto.
 */
export function installCryptoPolyfill(): void {
  const target = globalThis as unknown as { crypto?: Record<string, unknown> };
  const existing = target.crypto;

  if (existing?.getRandomValues && existing.subtle) return;

  const polyfilled = {
    getRandomValues: existing?.getRandomValues
      ? (existing.getRandomValues as (array: unknown) => unknown).bind(existing)
      : Crypto.getRandomValues,
    randomUUID: Crypto.randomUUID,
    subtle: existing?.subtle ?? {
      digest: (_algorithm: string, data: BufferSource) =>
        Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data),
    },
  };

  Object.defineProperty(target, 'crypto', {
    value: polyfilled,
    configurable: true,
    writable: true,
  });
}
