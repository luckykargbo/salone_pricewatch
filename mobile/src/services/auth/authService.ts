import * as Linking from 'expo-linking';

import { getSupabaseClient } from '@/services/supabase/client';

import { fail, ok, Result, toAppErrorCode } from './authErrors';

export interface RegistrationInput {
  fullName: string;
  email: string;
  password: string;
  phone: string | null;
}

/** Deep links must also be listed in the Supabase dashboard (docs/AUTHENTICATION_SETUP.md). */
function buildRedirectUrl(path: string): string {
  try {
    return Linking.createURL(path, { scheme: 'salonepricewatch' });
  } catch {
    return `salonepricewatch://${path}`;
  }
}

export const getVerificationRedirect = () => buildRedirectUrl('auth/callback');
export const getRecoveryRedirect = () => buildRedirectUrl('auth/reset-password');

type Client = NonNullable<ReturnType<typeof getSupabaseClient>>;

async function run<T>(task: (client: Client) => Promise<Result<T>>): Promise<Result<T>> {
  const client = getSupabaseClient();
  if (!client) return fail('not_configured');
  try {
    return await task(client);
  } catch (error) {
    return fail(toAppErrorCode(error));
  }
}

/**
 * Only profile fields are sent. The citizen role is assigned by a database trigger; user metadata
 * is client-controlled and must never be used for authorization.
 */
export const register = (input: RegistrationInput) =>
  run<{ needsVerification: boolean }>(async (client) => {
    const { data, error } = await client.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: getVerificationRedirect(),
        data: { full_name: input.fullName, phone: input.phone, terms_accepted: true },
      },
    });
    if (error) return fail(toAppErrorCode(error));
    // For an already-registered address Supabase returns a look-alike user without a session.
    // Both cases continue to the same screen so account existence is not revealed.
    return ok({ needsVerification: !data.session });
  });

export const signIn = (email: string, password: string) =>
  run(async (client) => {
    const { error } = await client.auth.signInWithPassword({ email, password });
    return error ? fail(toAppErrorCode(error)) : ok(undefined);
  });

/** Signs out this device. auth-js removes the local session even when offline. */
export const signOut = () =>
  run(async (client) => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    return error ? fail(toAppErrorCode(error)) : ok(undefined);
  });

/** Errors that could reveal whether an account exists are reported as success. */
function neutralResult(error: unknown): Result {
  const code = (error as { code?: string } | null)?.code;
  if (!error || code === 'user_not_found' || code === 'over_email_send_rate_limit') {
    return ok(undefined);
  }
  return fail(toAppErrorCode(error));
}

export const requestPasswordReset = (email: string) =>
  run(async (client) => {
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: getRecoveryRedirect(),
    });
    return neutralResult(error);
  });

export const resendVerification = (email: string) =>
  run(async (client) => {
    const { error } = await client.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: getVerificationRedirect() },
    });
    return neutralResult(error);
  });

/**
 * Completes an emailed link. Only PKCE codes are accepted: they need the verifier stored on this
 * device, so a crafted link containing someone else's tokens cannot sign the citizen in.
 */
export const exchangeLinkCode = (code: string) =>
  run<{ isRecovery: boolean }>(async (client) => {
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error) return fail(toAppErrorCode(error));
    // auth-js returns redirectType at runtime but omits it from this method's public type.
    const { redirectType } = data as { redirectType?: string | null };
    return ok({ isRecovery: redirectType === 'recovery' });
  });

export const updatePassword = (password: string) =>
  run(async (client) => {
    const { error } = await client.auth.updateUser({ password });
    if (error) return fail(toAppErrorCode(error));
    // Best effort: end sessions on other devices after a password change.
    await client.auth.signOut({ scope: 'others' }).catch(() => undefined);
    return ok(undefined);
  });
