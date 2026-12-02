import { MessageKey } from '@/i18n';

export type FieldError = MessageKey | null;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ');
export const normalizePhone = (phone: string) => phone.replace(/[\s()-]/g, '') || null;

export function validateFullName(name: string): FieldError {
  const value = normalizeName(name);
  if (!value) return 'validation.fullName.required';
  return value.length < 2 || value.length > 100 ? 'validation.fullName.length' : null;
}

export function validateEmail(email: string): FieldError {
  const value = normalizeEmail(email);
  if (!value) return 'validation.email.required';
  return value.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value)
    ? null
    : 'validation.email.invalid';
}

export function validateNewPassword(password: string): FieldError {
  if (!password) return 'validation.password.required';
  // 72 bytes is the limit of the bcrypt hash used by Supabase Auth.
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
    return 'validation.password.length';
  }
  if (!/\p{L}/u.test(password)) return 'validation.password.letter';
  return /\d/.test(password) ? null : 'validation.password.number';
}

export function validateConfirmPassword(password: string, confirmation: string): FieldError {
  if (!confirmation) return 'validation.confirmPassword.required';
  return password === confirmation ? null : 'validation.confirmPassword.mismatch';
}

/** Phone is optional; an empty value is valid. */
export function validatePhone(phone: string): FieldError {
  const value = normalizePhone(phone);
  return value === null || /^\+?\d{7,15}$/.test(value) ? null : 'validation.phone.invalid';
}

export function validateLocality(locality: string): FieldError {
  return locality.trim().length > 100 ? 'validation.locality.length' : null;
}

export type PasswordStrength = 'weak' | 'fair' | 'strong';

/** Guidance only; the server enforces the real password policy. */
export function getPasswordStrength(password: string): PasswordStrength {
  if (validateNewPassword(password)) return 'weak';
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  return password.length >= 12 && variety >= 3 ? 'strong' : 'fair';
}

export interface RegistrationForm {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  acceptedTerms: boolean;
}

export type FormErrors<T> = Partial<Record<keyof T, MessageKey>>;

/** Drops empty entries so callers can test `Object.keys(errors).length`. */
function collect<T>(entries: Partial<Record<keyof T, FieldError>>): FormErrors<T> {
  return Object.fromEntries(
    Object.entries(entries).filter(([, value]) => value),
  ) as FormErrors<T>;
}

export const validateRegistration = (form: RegistrationForm) =>
  collect<RegistrationForm>({
    fullName: validateFullName(form.fullName),
    email: validateEmail(form.email),
    password: validateNewPassword(form.password),
    confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
    phone: validatePhone(form.phone),
    acceptedTerms: form.acceptedTerms ? null : 'validation.terms.required',
  });

export const validateLogin = (form: { email: string; password: string }) =>
  collect<typeof form>({
    email: validateEmail(form.email),
    // Existing passwords are only checked for presence, never against the new-password policy.
    password: form.password ? null : 'validation.password.required',
  });

export const validatePasswordReset = (form: { password: string; confirmPassword: string }) =>
  collect<typeof form>({
    password: validateNewPassword(form.password),
    confirmPassword: validateConfirmPassword(form.password, form.confirmPassword),
  });
