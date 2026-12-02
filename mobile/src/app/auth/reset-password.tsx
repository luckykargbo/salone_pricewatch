import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import {
  AuthScreen,
  InlineNotice,
  LoadingIndicator,
  PasswordField,
  PrimaryButton,
  SecondaryButton,
  StatusCard,
} from '@/components';
import { resetToHome } from '@/features/auth/navigation';
import { validatePasswordReset } from '@/features/auth/validation';
import { useAuthLink } from '@/hooks/useAuthLink';
import { useSubmit } from '@/hooks/useSubmit';
import { AppErrorCode, errorMessage } from '@/services/auth/authErrors';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { enterGuestMode } = useAppState();
  const { status, updatePassword, signOut } = useAuth();
  const link = useAuthLink();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<ReturnType<typeof validatePasswordReset>>({});
  const [failure, setFailure] = useState<AppErrorCode | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, submit] = useSubmit();

  const handleSubmit = () =>
    submit(async () => {
      const found = validatePasswordReset({ password, confirmPassword });
      setErrors(found);
      setFailure(null);
      if (Object.keys(found).length > 0) return;
      const result = await updatePassword(password);
      if (!result.ok) {
        setFailure(result.error);
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setDone(true);
    });

  const handleCancel = () =>
    submit(async () => {
      await signOut();
      await enterGuestMode();
      resetToHome(router);
    });

  if (done) {
    return (
      <AuthScreen title="Reset Password">
        <StatusCard
          tone="success"
          iconName="checkmark-circle-outline"
          title="Password updated"
          description="You are signed in with your new password."
        >
          <PrimaryButton label="Continue" onPress={() => resetToHome(router)} />
        </StatusCard>
      </AuthScreen>
    );
  }

  if (link.kind === 'working' || status === 'initializing') {
    return (
      <AuthScreen title="Reset Password">
        <LoadingIndicator message="Checking your reset link" />
      </AuthScreen>
    );
  }

  // The form needs a genuine recovery session, never just a signed-in one.
  if (status !== 'password-recovery') {
    return (
      <AuthScreen title="Reset Password">
        <StatusCard
          tone="danger"
          iconName="alert-circle-outline"
          title="This reset link cannot be used"
          description={errorMessage(
            failure ?? (link.kind === 'error' ? link.error : 'link_invalid'),
          )}
        >
          <PrimaryButton
            label="Request a New Link"
            onPress={() => router.replace('/auth/forgot-password')}
          />
          <SecondaryButton
            label="Go to Home"
            variant="ghost"
            onPress={() => resetToHome(router)}
          />
        </StatusCard>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Set New Password" subtitle="Choose a password you do not use elsewhere">
      {failure ? <InlineNotice tone="danger" message={errorMessage(failure)} /> : null}
      <PasswordField
        label="New password"
        isNew
        showStrength
        helperText="At least 8 characters, with a letter and a number."
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        editable={!submitting}
      />
      <PasswordField
        label="Confirm new password"
        isNew
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirmPassword}
        editable={!submitting}
      />
      <PrimaryButton label="Update Password" onPress={handleSubmit} loading={submitting} />
      <SecondaryButton
        label="Cancel and Sign Out"
        variant="ghost"
        onPress={handleCancel}
        disabled={submitting}
      />
    </AuthScreen>
  );
}
