import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { goBack, openAboveHome } from '@/features/auth/navigation';
import { ProfilePatch } from '@/services/account/accountService';
import { AppErrorCode } from '@/services/auth/authErrors';
import { useAccount } from '@/stores/accountStore';

import { useSubmit } from './useSubmit';

type Step = 'profile' | 'district' | 'commodities' | 'notifications';

const NEXT: Record<Step, Href> = {
  profile: { pathname: '/account/district', params: { flow: 'setup' } },
  district: { pathname: '/account/commodities', params: { flow: 'setup' } },
  commodities: { pathname: '/account/notifications', params: { flow: 'setup' } },
  notifications: '/account/complete',
};

const ORDER: Step[] = ['profile', 'district', 'commodities', 'notifications'];

/** Each account screen works as a setup step (`?flow=setup`) and as a stand-alone editor. */
export function useAccountStep(step: Step) {
  const router = useRouter();
  const { flow } = useLocalSearchParams<{ flow?: string }>();
  const isSetup = flow === 'setup';
  const { save } = useAccount();
  const [failure, setFailure] = useState<AppErrorCode | null>(null);
  const [submitting, submit] = useSubmit();

  const advance = () => {
    if (!isSetup) goBack(router);
    else if (step === 'notifications') openAboveHome(router, NEXT[step]);
    else router.push(NEXT[step]);
  };

  const finishFlag = isSetup && step === 'notifications' ? { setupCompleted: true } : {};

  return {
    isSetup,
    failure,
    submitting,
    subtitle: isSetup ? `Account setup — step ${ORDER.indexOf(step) + 1} of 4` : undefined,
    saveLabel: isSetup ? 'Save and Continue' : 'Save',
    saveAndAdvance: (patch: ProfilePatch) =>
      submit(async () => {
        setFailure(null);
        const result = await save({ ...patch, ...finishFlag });
        if (result.ok) advance();
        else setFailure(result.error);
      }),
    skip: () =>
      submit(async () => {
        // Skipping is never blocked by a failed save.
        if (finishFlag.setupCompleted) await save(finishFlag);
        advance();
      }),
  };
}
