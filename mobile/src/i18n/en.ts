/** English message catalogue. Other languages implement the same keys (see ./index.ts). */
export const en = {
  // Validation
  'validation.fullName.required': 'Enter your full name.',
  'validation.fullName.length': 'Your name must be between 2 and 100 characters.',
  'validation.email.required': 'Enter your email address.',
  'validation.email.invalid': 'Enter a valid email address, for example name@example.com.',
  'validation.password.required': 'Enter your password.',
  'validation.password.length': 'Use between 8 and 72 characters.',
  'validation.password.letter': 'Include at least one letter.',
  'validation.password.number': 'Include at least one number.',
  'validation.confirmPassword.required': 'Enter your password again.',
  'validation.confirmPassword.mismatch': 'The passwords do not match.',
  'validation.phone.invalid': 'Enter a valid phone number, for example +232 76 000000.',
  'validation.locality.length': 'Use 100 characters or fewer.',
  'validation.terms.required': 'You must agree before creating an account.',
  'validation.district.required': 'Select a district, or skip this step.',

  // Service errors
  'error.not_configured':
    'Account services are not connected in this version of the app. You can continue as a guest.',
  'error.network': 'We could not reach the service. Check your connection and try again.',
  'error.invalid_credentials': 'The email address or password is incorrect.',
  'error.email_not_confirmed': 'Verify your email address before signing in.',
  'error.rate_limited': 'Too many attempts. Please wait a few minutes and try again.',
  'error.weak_password': 'Choose a stronger password.',
  'error.same_password': 'Choose a password different from your current one.',
  'error.email_invalid': 'This email address cannot be used. Check it and try again.',
  'error.registration_failed':
    'We could not create an account with these details. If you already have an account, sign in or reset your password.',
  'error.signup_disabled': 'New accounts cannot be created at the moment.',
  'error.link_expired': 'This link has expired or has already been used. Request a new one.',
  'error.link_invalid': 'This link is not valid. Request a new one.',
  'error.link_other_device':
    'Open the link on the same phone and app where you requested it, or request a new one here.',
  'error.session_expired': 'Your session has expired. Please sign in again.',
  'error.data_unavailable': 'Your account details are not available right now. Please try again later.',
  'error.unknown': 'Something went wrong. Please try again.',
} as const;

export type MessageKey = keyof typeof en;
