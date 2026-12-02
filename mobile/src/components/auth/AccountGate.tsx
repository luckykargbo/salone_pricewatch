import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';

import { goBack, ReturnTarget } from '@/features/auth/navigation';
import { CitizenProfile } from '@/services/account/accountService';
import { errorMessage } from '@/services/auth/authErrors';
import { useAccount } from '@/stores/accountStore';
import { useAuth } from '@/stores/authStore';

import { ErrorState } from '../common/ErrorState';
import { LoadingIndicator } from '../common/LoadingIndicator';
import { PrimaryButton } from '../common/PrimaryButton';
import { SecondaryButton } from '../common/SecondaryButton';

import { AuthScreen } from './AuthScreen';
import { StatusCard } from './StatusCard';

export interface AccountGateProps {
  title: string;
  /** Completes the sentence "Sign in to …". */
  purpose: string;
  iconName: keyof typeof Ionicons.glyphMap;
  returnTo: ReturnTarget;
  children: (profile: CitizenProfile) => React.ReactNode;
}

/**
 * Protects personal screens. It is a user-experience guard only: the data itself is protected by
 * Row Level Security on the server.
 */
export const AccountGate: React.FC<AccountGateProps> = ({
  title,
  purpose,
  iconName,
  returnTo,
  children,
}) => {
  const router = useRouter();
  const { status } = useAuth();
  const { profile, error, reload } = useAccount();

  if (status === 'authenticated' && profile) return <>{children(profile)}</>;

  let content: React.ReactNode;
  if (status === 'initializing' || (status === 'authenticated' && !error)) {
    content = <LoadingIndicator message="Loading your account" />;
  } else if (status === 'authenticated' && error) {
    content = (
      <ErrorState
        title="Account unavailable"
        description={errorMessage(error)}
        onRetry={reload}
      />
    );
  } else if (status === 'password-recovery') {
    content = (
      <StatusCard
        tone="warning"
        iconName="key-outline"
        title="Finish resetting your password"
        description="Choose a new password before opening your account."
      >
        <PrimaryButton
          label="Set New Password"
          onPress={() => router.push('/auth/reset-password')}
        />
      </StatusCard>
    );
  } else {
    content = (
      <StatusCard
        tone="primary"
        iconName={iconName}
        title={`Sign in to ${purpose}`}
        description="Public price information stays available without an account."
      >
        <PrimaryButton
          label="Sign In"
          onPress={() => router.push({ pathname: '/auth/sign-in', params: { returnTo } })}
        />
        <SecondaryButton
          label="Create Account"
          variant="subtle"
          onPress={() => router.push('/auth/create-account')}
        />
        <SecondaryButton label="Not Now" variant="ghost" onPress={() => goBack(router)} />
      </StatusCard>
    );
  }

  return <AuthScreen title={title}>{content}</AuthScreen>;
};
