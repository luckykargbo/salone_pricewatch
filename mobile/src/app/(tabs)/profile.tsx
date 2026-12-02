import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  InlineNotice,
  LoadingIndicator,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { APP_IDENTITY } from '@/constants/app';
import { getDistrict } from '@/data/districts';
import { resetToHome } from '@/features/auth/navigation';
import { useSubmit } from '@/hooks/useSubmit';
import { errorMessage } from '@/services/auth/authErrors';
import { useAccount } from '@/stores/accountStore';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';
import { useOfflineSync } from '@/stores/offlineStore';
import { useTheme } from '@/theme';

const ACCOUNT_LINKS = [
  { href: '/account/profile', label: 'Edit Profile', icon: 'person-outline' },
  { href: '/account/district', label: 'District & Location Preferences', icon: 'location-outline' },
  { href: '/account/commodities', label: 'Followed Commodities', icon: 'heart-outline' },
  { href: '/notifications/subscriptions', label: 'Manage Price Subscriptions', icon: 'pricetag-outline' },
  { href: '/notifications/preferences', label: 'Notification Settings', icon: 'notifications-outline' },
] as const;

const SETTINGS_LINKS = [
  { href: '/settings', label: 'App Settings', icon: 'settings-outline' },
  { href: '/settings/privacy', label: 'Privacy & Security', icon: 'shield-checkmark-outline' },
  { href: '/auth/forgot-password', label: 'Change Password', icon: 'key-outline' },
] as const;

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { accessMode, enterGuestMode, resetOnboarding } = useAppState();
  const { status, user, notice, signOut } = useAuth();
  const { profile } = useAccount();
  const offline = useOfflineSync();
  const [signingOut, submit] = useSubmit();
  const isSignedIn = status === 'authenticated';

  const districtName = getDistrict(profile?.districtCode)?.name ?? 'Not selected';
  const accountStateNote = profile?.setupCompleted ? 'Account Ready' : 'Setup In Progress';

  const handleSignOut = () =>
    submit(async () => {
      await signOut();
      await enterGuestMode();
      resetToHome(router);
    });

  const handleReplayOnboarding = async () => {
    await resetOnboarding();
    router.replace('/onboarding');
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="My Profile"
          subtitle="Citizen Account, Preferences & Offline Controls"
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.md, paddingBottom: theme.spacing.xl }}>
        {offline.isOffline ? (
          <InlineNotice
            tone="warning"
            message="You are currently offline. Showing cached information where available."
          />
        ) : null}

        <AppCard variant="elevated">
          <View style={styles.profileRow}>
            <View
              style={[
                styles.avatar,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderRadius: theme.radius.full,
                },
              ]}
            >
              <Ionicons name="person-outline" size={26} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: theme.spacing.sm }}>
              <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                {isSignedIn
                  ? profile?.fullName || 'Citizen'
                  : accessMode === 'guest'
                    ? 'Guest Citizen'
                    : 'Public Visitor'}
              </Text>
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                {isSignedIn ? user?.email : 'Browsing without an account'}
              </Text>
              {isSignedIn ? (
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                  District: {districtName} • {accountStateNote}
                </Text>
              ) : null}
            </View>
            <Badge
              label={isSignedIn ? 'Signed In' : 'Guest Mode'}
              variant={isSignedIn ? 'success' : 'primary'}
            />
          </View>

          <Divider spacingVertical={theme.spacing.md} />

          <View style={{ gap: theme.spacing.xs }}>
            {status === 'initializing' ? (
              <LoadingIndicator size="small" message="Checking your session" />
            ) : status === 'password-recovery' ? (
              <SecondaryButton
                label="Finish Resetting Password"
                variant="outline"
                onPress={() => router.push('/auth/reset-password')}
              />
            ) : isSignedIn ? (
              <>
                {profile && !profile.setupCompleted ? (
                  <SecondaryButton
                    label="Finish Account Setup"
                    variant="outline"
                    onPress={() =>
                      router.push({ pathname: '/account/profile', params: { flow: 'setup' } })
                    }
                  />
                ) : null}
                <SecondaryButton
                  label="Sign Out"
                  variant="ghost"
                  onPress={handleSignOut}
                  loading={signingOut}
                  leftIcon={
                    <Ionicons name="log-out-outline" size={18} color={theme.colors.primary} />
                  }
                />
              </>
            ) : (
              <>
                {notice ? <InlineNotice tone="warning" message={errorMessage(notice)} /> : null}
                <SecondaryButton
                  label="Sign In"
                  variant="outline"
                  onPress={() => router.push('/auth/sign-in')}
                  leftIcon={
                    <Ionicons name="log-in-outline" size={18} color={theme.colors.primary} />
                  }
                />
                <SecondaryButton
                  label="Create Account"
                  variant="subtle"
                  onPress={() => router.push('/auth/create-account')}
                  leftIcon={
                    <Ionicons name="person-add-outline" size={18} color={theme.colors.primary} />
                  }
                />
              </>
            )}
          </View>
        </AppCard>

        <SectionHeader
          title="My Account"
          subtitle={isSignedIn ? undefined : 'Sign in to personalise the app.'}
        />

        <AppCard variant="outlined">
          <View style={{ gap: theme.spacing.xs }}>
            {ACCOUNT_LINKS.map((link) => (
              <SecondaryButton
                key={link.href}
                label={link.label}
                variant="subtle"
                onPress={() => router.push(link.href as Href)}
                leftIcon={<Ionicons name={link.icon} size={18} color={theme.colors.primary} />}
              />
            ))}
          </View>
        </AppCard>

        <SectionHeader
          title="Settings & Security"
          subtitle="Theme, language, offline sync and account protection"
        />

        <AppCard variant="outlined">
          <View style={{ gap: theme.spacing.xs }}>
            {SETTINGS_LINKS.map((link) => (
              <SecondaryButton
                key={link.href}
                label={link.label}
                variant="subtle"
                onPress={() => router.push(link.href as Href)}
                leftIcon={<Ionicons name={link.icon} size={18} color={theme.colors.primary} />}
              />
            ))}
            <SecondaryButton
              label="Replay Onboarding Experience"
              variant="ghost"
              onPress={handleReplayOnboarding}
              leftIcon={<Ionicons name="refresh-outline" size={18} color={theme.colors.primary} />}
            />
          </View>
        </AppCard>

        <SectionHeader
          title="Citizen Participation"
          subtitle="Report observed market prices or submit a public complaint"
        />

        <AppCard variant="outlined">
          <View style={{ gap: theme.spacing.xs }}>
            <SecondaryButton
              label="Submit a Price Report"
              variant="subtle"
              onPress={() => router.push('/reports/submit' as Href)}
              leftIcon={<Ionicons name="add-circle-outline" size={18} color={theme.colors.primary} />}
            />
            <SecondaryButton
              label="View My Price Reports"
              variant="subtle"
              onPress={() => router.push('/reports' as Href)}
              leftIcon={<Ionicons name="document-text-outline" size={18} color={theme.colors.primary} />}
            />
            <SecondaryButton
              label="Submit a Public Complaint"
              variant="subtle"
              onPress={() => router.push('/complaints/submit' as Href)}
              leftIcon={<Ionicons name="chatbox-ellipses-outline" size={18} color={theme.colors.primary} />}
            />
            <SecondaryButton
              label="My Complaints & Tracking"
              variant="subtle"
              onPress={() => router.push('/complaints' as Href)}
              leftIcon={<Ionicons name="shield-outline" size={18} color={theme.colors.primary} />}
            />
          </View>
        </AppCard>

        <Text style={[theme.typography.caption, { color: theme.colors.textMuted, textAlign: 'center' }]}>
          {APP_IDENTITY.name} • {APP_IDENTITY.phaseLabel}
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
