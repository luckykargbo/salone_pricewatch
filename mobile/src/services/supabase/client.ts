import { createClient, SupabaseClient } from '@supabase/supabase-js';

import { supabaseConfig } from '@/config/env';

import { installCryptoPolyfill } from './cryptoPolyfill';
import { secureSessionStorage } from './secureSessionStorage';

let client: SupabaseClient | null = null;

/** Returns null when Supabase is not configured. Never throws. */
export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseConfig) return null;
  if (!client) {
    installCryptoPolyfill();
    client = createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
      auth: {
        storage: secureSessionStorage,
        storageKey: 'salone-pricewatch-auth',
        autoRefreshToken: true,
        persistSession: true,
        // Links are handled explicitly by the auth screens, never by URL sniffing.
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    });
  }
  return client;
}
