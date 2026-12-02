import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  InlineNotice,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  SelectableRow,
} from '@/components';
import { resetToHome } from '@/features/auth/navigation';
import { useSubmit } from '@/hooks/useSubmit';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';
import { useTheme } from '@/theme';

export default function PrivacySecurityScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { status, user, signOut } = useAuth();
  const { enterGuestMode } = useAppState();
  const [signingOut, submitSignOut] = useSubmit();
  const [confirmDeletionChecked, setConfirmDeletionChecked] = useState(false);
  const [deletionNotice, setDeletionNotice] = useState<string | null>(null);

  const isSignedIn = status === 'authenticated' && user !== null;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  const handleSignOut = () =>
    submitSignOut(async () => {
      await signOut();
      await enterGuestMode();
      resetToHome(router);
    });

  const handleRequestDeletion = () => {
    if (!confirmDeletionChecked) return;
    setDeletionNotice(
      'Account deletion requires authorized server-side review so public market audit logs remain intact. Please contact Salone PriceWatch Citizen Support with your registered email to complete permanent account removal.',
    );
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Privacy & Security"
          subtitle="Password, sessions and account data protection"
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {/* A. Password & Authentication */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Password & Account Security"
            subtitle="Managed securely through Supabase Auth"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                Session Status
              </Text>
              <Badge
                label={isSignedIn ? 'Authenticated' : 'Guest Mode'}
                variant={isSignedIn ? 'success' : 'neutral'}
              />
            </View>
            {isSignedIn ? (
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Signed in as {user.email}. Access tokens are stored securely on-device via Expo
                SecureStore and are never written to application logs.
              </Text>
            ) : (
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                You are browsing in Guest Mode. Sign in to manage password and account settings.
              </Text>
            )}

            <View style={{ gap: theme.spacing.xs }}>
              <SecondaryButton
                label="Change or Reset Password"
                variant="outline"
                onPress={() => router.push('/auth/forgot-password')}
                leftIcon={<Ionicons name="key-outline" size={18} color={theme.colors.primary} />}
                testID="privacy-change-password"
              />
              {isSignedIn ? (
                <SecondaryButton
                  label="Sign Out of This Device"
                  variant="ghost"
                  loading={signingOut}
                  onPress={handleSignOut}
                  leftIcon={
                    <Ionicons name="log-out-outline" size={18} color={theme.colors.primary} />
                  }
                  testID="privacy-sign-out"
                />
              ) : null}
            </View>
          </AppCard>
        </View>

        {/* B. Data Transparency */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Public Data Integrity"
            subtitle="How Salone PriceWatch protects citizen trust"
          />
          <AppCard variant="tinted" style={{ gap: theme.spacing.xs }}>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              • Citizens cannot alter their account role or administrative permissions from the
              mobile app; Row Level Security enforces strict account boundaries.
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              • Observed market prices, official government announcements, and statistical price
              forecasts are always stored and displayed separately.
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              • Location preferences are chosen manually by you; GPS access is never requested
              unnecessarily.
            </Text>
          </AppCard>
        </View>

        {/* C. Account Deletion Request */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Account Deletion"
            subtitle="Request permanent removal of your citizen account"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.sm }}>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
              Deleting your account removes your personal profile, saved preferences, and price
              alert subscriptions. Protected public government records and anonymized audit history
              are retained in accordance with public-record integrity requirements.
            </Text>
            <Divider spacingVertical={theme.spacing.xxs} />
            <SelectableRow
              type="checkbox"
              label="I understand the consequences of account deletion"
              selected={confirmDeletionChecked}
              onPress={() => setConfirmDeletionChecked((v) => !v)}
            />
            {deletionNotice ? <InlineNotice tone="warning" message={deletionNotice} /> : null}
            <SecondaryButton
              label="Request Account Deletion"
              variant="outline"
              disabled={!confirmDeletionChecked}
              onPress={handleRequestDeletion}
              leftIcon={<Ionicons name="alert-circle-outline" size={18} color={theme.colors.danger} />}
              testID="privacy-request-deletion"
            />
          </AppCard>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
