import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';

import {
  AuthScreen,
  InlineNotice,
  PrimaryButton,
  SecondaryButton,
  StatusCard,
  TextField,
} from '@/components';
import { resetToHome } from '@/features/auth/navigation';
import { FieldError, normalizeEmail, validateEmail } from '@/features/auth/validation';
import { useSubmit } from '@/hooks/useSubmit';
import { AppErrorCode, errorMessage } from '@/services/auth/authErrors';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';

/** Matches Supabase's default minimum interval between emails to one address. */
const RESEND_COOLDOWN_MS = 60_000;

export default function VerifyEmailScreen() {
  const router = useRouter();
  const { enterGuestMode } = useAppState();
  const { pendingEmail, resendVerification } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<FieldError>(null);
  const [failure, setFailure] = useState<AppErrorCode | null>(null);
  const [cooldown, setCooldown] = useState(false);
  const [submitting, submit] = useSubmit();

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(false), RESEND_COOLDOWN_MS);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResend = () =>
    submit(async () => {
      const target = pendingEmail ?? normalizeEmail(email);
      const found = validateEmail(target);
      setError(found);
      setFailure(null);
      if (found) return;
      const result = await resendVerification(target);
      if (result.ok) setCooldown(true);
      else setFailure(result.error);
    });

  const handleGuest = async () => {
    await enterGuestMode();
    resetToHome(router);
  };

  return (
    <AuthScreen title="Verify Email">
      <StatusCard
        tone="primary"
        iconName="mail-unread-outline"
        title="Check your email"
        description={
          pendingEmail
            ? `We sent instructions to ${pendingEmail}. Open the link on this phone to verify your address. Check your spam folder too.`
            : 'Enter the address you registered with to receive a new verification link.'
        }
      >
        {failure ? <InlineNotice tone="danger" message={errorMessage(failure)} /> : null}
        {cooldown ? (
          <InlineNotice
            tone="info"
            message="If this address still needs verification, a new link is on its way. You can request another in a minute."
          />
        ) : null}
        {pendingEmail ? null : (
          <TextField
            label="Email address"
            value={email}
            onChangeText={setEmail}
            error={error}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            editable={!submitting}
          />
        )}
        <PrimaryButton
          label="Resend Verification Email"
          onPress={handleResend}
          loading={submitting}
          disabled={cooldown}
        />
        <SecondaryButton
          label="I Have Verified — Sign In"
          variant="outline"
          onPress={() => router.replace('/auth/sign-in')}
        />
        <SecondaryButton label="Continue as Guest" variant="ghost" onPress={handleGuest} />
      </StatusCard>
    </AuthScreen>
  );
}
