import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { AppErrorCode, getLinkError } from '@/services/auth/authErrors';
import { useAuth } from '@/stores/authStore';

export type AuthLinkState =
  /** Opened without a code or an error. */
  | { kind: 'none' }
  | { kind: 'working' }
  | { kind: 'error'; error: AppErrorCode }
  | { kind: 'done'; isRecovery: boolean };

/** Completes the emailed link that opened this screen. Each single-use code is exchanged once. */
export function useAuthLink(): AuthLinkState {
  const params = useLocalSearchParams();
  const { status, completeLink } = useAuth();
  const code = typeof params.code === 'string' ? params.code : null;
  const linkError = getLinkError(params);
  const started = useRef<string | null>(null);
  const [outcome, setOutcome] = useState<{ code: string; state: AuthLinkState } | null>(null);

  useEffect(() => {
    if (!code || linkError || status === 'initializing' || started.current === code) return;
    started.current = code;
    completeLink(code).then((result) => {
      if (started.current !== code) return;
      setOutcome({
        code,
        state: result.ok
          ? { kind: 'done', isRecovery: result.data.isRecovery }
          : { kind: 'error', error: result.error },
      });
    });
  }, [code, linkError, status, completeLink]);

  if (linkError) return { kind: 'error', error: linkError };
  if (!code) return { kind: 'none' };
  return outcome?.code === code ? outcome.state : { kind: 'working' };
}
