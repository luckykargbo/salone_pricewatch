import { Redirect, useRouter } from 'expo-router';
import React from 'react';

import { AuthScreen, LoadingIndicator, PrimaryButton, SecondaryButton, StatusCard } from '@/components';
import { resetToHome, startAccountSetup } from '@/features/auth/navigation';
import { useAuthLink } from '@/hooks/useAuthLink';
import { errorMessage } from '@/services/auth/authErrors';

/** Destination of the email verification link. */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const link = useAuthLink();

  if (link.kind === 'working') {
    return (
      <AuthScreen title="Verify Email">
        <LoadingIndicator message="Verifying your email address" />
      </AuthScreen>
    );
  }

  if (link.kind === 'done') {
    if (link.isRecovery) return <Redirect href="/auth/reset-password" />;
    return (
      <AuthScreen title="Verify Email">
        <StatusCard
          tone="success"
          iconName="checkmark-circle-outline"
          title="Email verified"
          description="Your account is active. Set your district and interests to personalise the app."
        >
          <PrimaryButton label="Set Up My Account" onPress={() => startAccountSetup(router)} />
          <SecondaryButton label="Do This Later" variant="ghost" onPress={() => resetToHome(router)} />
        </StatusCard>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Verify Email">
      <StatusCard
        tone="danger"
        iconName="alert-circle-outline"
        title="We could not complete verification"
        description={errorMessage(link.kind === 'error' ? link.error : 'link_invalid')}
      >
        <PrimaryButton
          label="Get a New Link"
          onPress={() => router.replace('/auth/verify-email')}
        />
        <SecondaryButton
          label="Already Verified? Sign In"
          variant="outline"
          onPress={() => router.replace('/auth/sign-in')}
        />
        <SecondaryButton label="Go to Home" variant="ghost" onPress={() => resetToHome(router)} />
      </StatusCard>
    </AuthScreen>
  );
}
