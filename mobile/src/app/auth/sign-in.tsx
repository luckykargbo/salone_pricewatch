import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';

import {
  AuthScreen,
  InlineNotice,
  PasswordField,
  PrimaryButton,
  SecondaryButton,
  StatusCard,
  TextField,
} from '@/components';
import {
  finishSignIn,
  parseReturnTo,
  resetToHome,
  startAccountSetup,
} from '@/features/auth/navigation';
import { normalizeEmail, validateLogin } from '@/features/auth/validation';
import { useSubmit } from '@/hooks/useSubmit';
import { AppErrorCode, errorMessage } from '@/services/auth/authErrors';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';

export default function SignInScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ returnTo?: string }>();
  const returnTo = parseReturnTo(params.returnTo);
  const { enterGuestMode } = useAppState();
  const { status, notice, pendingEmail, signIn } = useAuth();

  const [alreadySignedIn] = useState(status === 'authenticated');
  const [email, setEmail] = useState(pendingEmail ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<ReturnType<typeof validateLogin>>({});
  const [failure, setFailure] = useState<AppErrorCode | null>(null);
  const [submitting, submit] = useSubmit();

  const handleSubmit = () =>
    submit(async () => {
      const found = validateLogin({ email, password });
      setErrors(found);
      setFailure(null);
      if (Object.keys(found).length > 0) return;

      const isFirstSignIn = pendingEmail !== null;
      const result = await signIn(normalizeEmail(email), password);
      if (!result.ok) {
        if (result.error === 'email_not_confirmed') router.push('/auth/verify-email');
        else setFailure(result.error);
        return;
      }
      setPassword('');
      if (isFirstSignIn && !returnTo) startAccountSetup(router);
      else finishSignIn(router, returnTo);
    });

  const handleGuest = async () => {
    await enterGuestMode();
    resetToHome(router);
  };

  if (alreadySignedIn) {
    return (
      <AuthScreen title="Sign In">
        <StatusCard
          tone="success"
          iconName="checkmark-circle-outline"
          title="You are signed in"
          description="Your session is active on this device."
        >
          <PrimaryButton label="Continue" onPress={() => finishSignIn(router, returnTo)} />
        </StatusCard>
      </AuthScreen>
    );
  }

  const message = failure ?? notice;

  return (
    <AuthScreen title="Sign In" subtitle="Access your Salone PriceWatch account">
      {message ? <InlineNotice tone="danger" message={errorMessage(message)} /> : null}
      <TextField
        label="Email address"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="username"
        editable={!submitting}
      />
      <PasswordField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        editable={!submitting}
        onSubmitEditing={handleSubmit}
      />
      <PrimaryButton label="Sign In" onPress={handleSubmit} loading={submitting} />
      <SecondaryButton
        label="Forgot Password?"
        variant="ghost"
        onPress={() => router.push('/auth/forgot-password')}
        disabled={submitting}
      />
      <SecondaryButton
        label="Create Account"
        variant="outline"
        onPress={() => router.push('/auth/create-account')}
        disabled={submitting}
      />
      <SecondaryButton
        label="Continue as Guest"
        variant="subtle"
        onPress={handleGuest}
        disabled={submitting}
        accessibilityHint="Browse public price information without an account"
      />
    </AuthScreen>
  );
}
