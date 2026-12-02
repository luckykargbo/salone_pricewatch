import { MessageKey, t } from '@/i18n';

export type AppErrorCode =
  | 'not_configured'
  | 'network'
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'rate_limited'
  | 'weak_password'
  | 'same_password'
  | 'email_invalid'
  | 'registration_failed'
  | 'signup_disabled'
  | 'link_expired'
  | 'link_invalid'
  | 'link_other_device'
  | 'session_expired'
  | 'data_unavailable'
  | 'unknown';

export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: AppErrorCode };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = (error: AppErrorCode): { ok: false; error: AppErrorCode } => ({
  ok: false,
  error,
});

const CODE_MAP: Record<string, AppErrorCode> = {
  invalid_credentials: 'invalid_credentials',
  user_not_found: 'invalid_credentials',
  user_banned: 'invalid_credentials',
  email_not_confirmed: 'email_not_confirmed',
  over_email_send_rate_limit: 'rate_limited',
  over_request_rate_limit: 'rate_limited',
  weak_password: 'weak_password',
  same_password: 'same_password',
  email_address_invalid: 'email_invalid',
  validation_failed: 'email_invalid',
  email_exists: 'registration_failed',
  user_already_exists: 'registration_failed',
  signup_disabled: 'signup_disabled',
  email_provider_disabled: 'signup_disabled',
  otp_expired: 'link_expired',
  flow_state_expired: 'link_expired',
  flow_state_not_found: 'link_expired',
  bad_code_verifier: 'link_other_device',
  pkce_code_verifier_not_found: 'link_other_device',
  access_denied: 'link_invalid',
  session_expired: 'session_expired',
  session_not_found: 'session_expired',
  refresh_token_not_found: 'session_expired',
  refresh_token_already_used: 'session_expired',
};

/**
 * Maps any thrown or returned error to a safe code. Provider message text is never shown or
 * logged, so it cannot leak account existence, tokens or internals.
 */
export function toAppErrorCode(error: unknown): AppErrorCode {
  if (!error || typeof error !== 'object') return 'unknown';
  const { name, code, status, message } = error as {
    name?: string;
    code?: string;
    status?: number;
    message?: string;
  };
  if (code && CODE_MAP[code]) return CODE_MAP[code];
  if (name === 'AuthPKCECodeVerifierMissingError') return 'link_other_device';
  if (name === 'AuthSessionMissingError') return 'session_expired';
  if (status === 429) return 'rate_limited';
  if (name === 'AuthRetryableFetchError') return 'network';
  if (/network request failed|failed to fetch|fetch failed/i.test(message ?? '')) return 'network';
  return 'unknown';
}

/** Error code carried by an auth redirect (query string or fragment), if any. */
export function getLinkError(
  params: Record<string, string | string[] | undefined>,
): AppErrorCode | null {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const fragment = new URLSearchParams(first(params['#']) ?? '');
  const code = first(params.error_code) ?? fragment.get('error_code') ?? undefined;
  const error = first(params.error) ?? fragment.get('error') ?? undefined;
  if (!code && !error) return null;
  return (code && CODE_MAP[code]) || 'link_invalid';
}

export const errorMessage = (code: AppErrorCode): string => t(`error.${code}` as MessageKey);
