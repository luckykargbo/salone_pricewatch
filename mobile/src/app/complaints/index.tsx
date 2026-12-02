import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  EmptyState,
  InlineNotice,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  TextField,
} from '@/components';
import {
  listSavedComplaintReceipts,
  trackComplaintByToken,
} from '@/services/citizenServices/citizenServicesApi';
import { useTheme } from '@/theme';
import { ComplaintReceipt, TrackedComplaint } from '@/types/citizenServices';

export default function MyComplaintsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [receipts, setReceipts] = useState<ComplaintReceipt[]>([]);
  const [refInput, setRefInput] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [tracked, setTracked] = useState<TrackedComplaint | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let active = true;
    listSavedComplaintReceipts().then((items) => {
      if (active) setReceipts(items);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  const handleTrack = async () => {
    setTrackError(null);
    setTracked(null);
    setSearching(true);
    try {
      const result = await trackComplaintByToken(refInput, tokenInput);
      if (!result) {
        setTrackError(
          'No matching complaint found. Both a valid Reference Number and private Tracking Code are required.',
        );
      } else {
        setTracked(result);
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="My Complaints"
          subtitle="Submit concerns or securely track complaint updates"
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        <PrimaryButton
          label="Submit a New Complaint"
          onPress={() => router.push('/complaints/submit' as Href)}
          leftIcon={<Ionicons name="chatbox-ellipses-outline" size={18} color={theme.colors.textOnPrimary} />}
        />

        {/* Secure Guest / Citizen Tracking */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Track a Complaint Securely"
            subtitle="Requires both your Reference Number and private Tracking Code"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.sm }}>
            <TextField
              label="Reference Number"
              value={refInput}
              onChangeText={setRefInput}
              placeholder="e.g. SPW-CMP-2026-A1B2C3"
              autoCapitalize="characters"
            />
            <TextField
              label="Private Tracking Code"
              value={tokenInput}
              onChangeText={setTokenInput}
              placeholder="Enter the tracking code given at submission"
              autoCapitalize="none"
            />
            {trackError ? <InlineNotice tone="danger" message={trackError} /> : null}
            <SecondaryButton
              label="Check Complaint Status"
              variant="outline"
              loading={searching}
              onPress={() => void handleTrack()}
              testID="track-complaint-btn"
            />
          </AppCard>

          {tracked ? (
            <View testID="tracked-complaint-card">
              <AppCard variant="elevated" style={{ gap: theme.spacing.xs }}>
              <View style={styles.rowBetween}>
                <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                  {tracked.referenceCode}
                </Text>
                <Badge label={tracked.status.replace(/_/g, ' ')} variant="primary" />
              </View>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                {tracked.subject}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Category: {tracked.categoryName} • Incident: {tracked.incidentDate}
              </Text>
              {tracked.publicResponse ? (
                <Text style={[theme.typography.bodySmall, { color: theme.colors.secondary }]}>
                  Public Update: {tracked.publicResponse}
                </Text>
              ) : null}
              <Divider spacingVertical={theme.spacing.xxs} />
              <Text style={[theme.typography.label, { color: theme.colors.textSecondary }]}>
                Status History
              </Text>
              {tracked.statusHistory.map((ev, idx) => (
                <Text
                  key={`${ev.status}-${idx}`}
                  style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
                >
                  • {ev.status.replace(/_/g, ' ')} ({ev.createdAt.slice(0, 10)})
                  {ev.publicNote ? ` — ${ev.publicNote}` : ''}
                </Text>
              ))}
              </AppCard>
            </View>
          ) : null}
        </View>

        {/* Saved Receipts on This Device */}
        <View style={{ gap: theme.spacing.sm }}>
          <SectionHeader
            title="Complaints Submitted from This Device"
            subtitle="Tap Copy or enter codes above to check latest status"
          />
          {receipts.length === 0 ? (
            <EmptyState
              iconName="shield-outline"
              title="No Saved Complaints"
              description="Submitted complaint receipts will appear here for convenient reference."
            />
          ) : (
            receipts.map((item) => (
              <AppCard key={item.id} variant="outlined" style={{ gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                    {item.referenceCode}
                  </Text>
                  <Badge label={item.status} variant="warning" />
                </View>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                  {item.subject}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  Tracking Code: {item.trackingToken}
                </Text>
              </AppCard>
            ))
          )}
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
