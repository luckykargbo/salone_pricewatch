import { deriveAuthStatus } from '@/features/auth/authStatus';
import { parseReturnTo } from '@/features/auth/navigation';
import {
  getPasswordStrength,
  normalizeEmail,
  normalizePhone,
  validateLogin,
  validatePasswordReset,
  validateRegistration,
} from '@/features/auth/validation';
import { en } from '@/i18n/en';
import { t } from '@/i18n';
import { errorMessage, getLinkError, toAppErrorCode } from '@/services/auth/authErrors';

const VALID = {
  fullName: 'Aminata Kamara',
  email: 'aminata@example.com',
  password: 'market2026',
  confirmPassword: 'market2026',
  phone: '',
  acceptedTerms: true,
};

describe('registration validation', () => {
  it('accepts a complete form without a phone number', () => {
    expect(validateRegistration(VALID)).toEqual({});
  });

  it('reports every missing field', () => {
    expect(
      validateRegistration({
        fullName: ' ',
        email: '',
        password: '',
        confirmPassword: '',
        phone: '',
        acceptedTerms: false,
      }),
    ).toEqual({
      fullName: 'validation.fullName.required',
      email: 'validation.email.required',
      password: 'validation.password.required',
      confirmPassword: 'validation.confirmPassword.required',
      acceptedTerms: 'validation.terms.required',
    });
  });

  it.each(['plain', 'a@b', 'a b@example.com', 'a@example..com', '@example.com'])(
    'rejects the email %s',
    (email) => {
      expect(validateRegistration({ ...VALID, email }).email).toBe('validation.email.invalid');
    },
  );

  it.each([
    ['short1', 'validation.password.length'],
    ['12345678', 'validation.password.letter'],
    ['abcdefgh', 'validation.password.number'],
    [`a1${'x'.repeat(71)}`, 'validation.password.length'],
    // 40 characters but 80 bytes, beyond the server's hash limit.
    [`1${'é'.repeat(39)}`, 'validation.password.length'],
  ])('rejects the password %s', (password, error) => {
    expect(validateRegistration({ ...VALID, password, confirmPassword: password }).password).toBe(
      error,
    );
  });

  it('rejects mismatched confirmation', () => {
    expect(validateRegistration({ ...VALID, confirmPassword: 'different1' }).confirmPassword).toBe(
      'validation.confirmPassword.mismatch',
    );
    expect(
      validatePasswordReset({ password: 'market2026', confirmPassword: 'other2026' }),
    ).toEqual({ confirmPassword: 'validation.confirmPassword.mismatch' });
  });

  it('validates and normalizes optional phone numbers', () => {
    expect(validateRegistration({ ...VALID, phone: '+232 76 000000' })).toEqual({});
    expect(validateRegistration({ ...VALID, phone: 'abc' }).phone).toBe('validation.phone.invalid');
    expect(normalizePhone('+232 (76) 000-000')).toBe('+23276000000');
    expect(normalizePhone('  ')).toBeNull();
  });

  it('rates password strength', () => {
    expect(getPasswordStrength('abc')).toBe('weak');
    expect(getPasswordStrength('market2026')).toBe('fair');
    expect(getPasswordStrength('Market-2026-Freetown')).toBe('strong');
  });
});

describe('login validation', () => {
  it('requires an email and password but not the new-password policy', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'validation.email.required',
      password: 'validation.password.required',
    });
    expect(validateLogin({ email: 'a@example.com', password: 'x' })).toEqual({});
  });

  it('normalizes email addresses', () => {
    expect(normalizeEmail('  Citizen@Example.COM ')).toBe('citizen@example.com');
  });
});

describe('auth status', () => {
  const base = {
    initialized: true,
    hasUser: false,
    isRecovery: false,
    pendingEmail: null,
    accessMode: 'unselected' as const,
  };

  it.each([
    [{ initialized: false, hasUser: true }, 'initializing'],
    [{}, 'unauthenticated'],
    [{ accessMode: 'guest' as const }, 'guest'],
    [{ pendingEmail: 'a@example.com', accessMode: 'guest' as const }, 'verification-pending'],
    [{ hasUser: true }, 'authenticated'],
    [{ hasUser: true, isRecovery: true }, 'password-recovery'],
    [{ isRecovery: true }, 'unauthenticated'],
  ])('%j -> %s', (patch, expected) => {
    expect(deriveAuthStatus({ ...base, ...patch })).toBe(expected);
  });
});

describe('return targets', () => {
  it('accepts only known account screens', () => {
    expect(parseReturnTo('/account/district')).toBe('/account/district');
    for (const value of [undefined, 'https://evil.example', '//evil', '/auth/sign-in', ['/account/district']]) {
      expect(parseReturnTo(value)).toBeNull();
    }
  });
});

describe('error mapping', () => {
  it('maps provider errors to safe codes', () => {
    expect(toAppErrorCode({ code: 'invalid_credentials' })).toBe('invalid_credentials');
    expect(toAppErrorCode({ code: 'user_not_found' })).toBe('invalid_credentials');
    expect(toAppErrorCode({ code: 'user_already_exists' })).toBe('registration_failed');
    expect(toAppErrorCode({ name: 'AuthRetryableFetchError', status: 0 })).toBe('network');
    expect(toAppErrorCode(new TypeError('Network request failed'))).toBe('network');
    expect(toAppErrorCode({ status: 429 })).toBe('rate_limited');
    expect(toAppErrorCode({ name: 'AuthPKCECodeVerifierMissingError' })).toBe('link_other_device');
    expect(toAppErrorCode('boom')).toBe('unknown');
  });

  it('never exposes provider text', () => {
    const code = toAppErrorCode({ code: 'weird', message: 'secret internals' });
    expect(errorMessage(code)).toBe(en['error.unknown']);
  });

  it('reads link errors from the query or the fragment', () => {
    expect(getLinkError({})).toBeNull();
    expect(getLinkError({ code: 'abc' })).toBeNull();
    expect(getLinkError({ error: 'access_denied', error_code: 'otp_expired' })).toBe('link_expired');
    expect(getLinkError({ '#': 'error=access_denied&error_code=otp_expired' })).toBe('link_expired');
    expect(getLinkError({ error: 'access_denied' })).toBe('link_invalid');
  });

  it('falls back to English for untranslated languages', () => {
    expect(t('error.network', 'kri')).toBe(en['error.network']);
  });
});
