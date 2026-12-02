import { AccessMode, AuthStatus } from '@/types';

/** The single place where authentication status is derived; it is never stored separately. */
export function deriveAuthStatus(state: {
  initialized: boolean;
  hasUser: boolean;
  isRecovery: boolean;
  pendingEmail: string | null;
  accessMode: AccessMode;
}): AuthStatus {
  if (!state.initialized) return 'initializing';
  if (state.hasUser) return state.isRecovery ? 'password-recovery' : 'authenticated';
  if (state.pendingEmail) return 'verification-pending';
  return state.accessMode === 'guest' ? 'guest' : 'unauthenticated';
}
