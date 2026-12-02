import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import { AuthScreen, InlineNotice, PrimaryButton, SecondaryButton, StatusCard, TextField } from '@/components';
import { goBack } from '@/features/auth/navigation';
import { FieldError, normalizeEmail, validateEmail } from '@/features/auth/validation';
import { useSubmit } from '@/hooks/useSubmit';
import { AppErrorCode, errorMessage } from '@/services/auth/authErrors';
import { useAuth } from '@/stores/authStore';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<FieldError>(null);
  const [failure, setFailure] = useState<AppErrorCode | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, submit] = useSubmit();

  const handleSubmit = () =>
    submit(async () => {
      const found = validateEmail(email);
      setError(found);
      setFailure(null);
      if (found) return;
      const result = await requestPasswordReset(normalizeEmail(email));
      if (result.ok) setSent(true);
      else setFailure(result.error);
    });

  if (sent) {
    return (
      <AuthScreen title="Reset Password">
        <StatusCard
          tone="primary"
          iconName="mail-outline"
          title="Check your email"
          description="If an account exists for that address, a password reset link is on its way. Open it on this phone. The link expires, so use it soon."
        >
          <PrimaryButton label="Back to Sign In" onPress={() => goBack(router)} />
          <SecondaryButton
            label="Use a Different Email"
            variant="ghost"
            onPress={() => setSent(false)}
          />
        </StatusCard>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Reset Password" subtitle="We will email you a secure link">
      {failure ? <InlineNotice tone="danger" message={errorMessage(failure)} /> : null}
      <TextField
        label="Email address"
        value={email}
        onChangeText={setEmail}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        editable={!submitting}
        onSubmitEditing={handleSubmit}
      />
      <PrimaryButton label="Send Reset Link" onPress={handleSubmit} loading={submitting} />
    </AuthScreen>
  );
}
