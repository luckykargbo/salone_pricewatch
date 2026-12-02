import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  InlineNotice,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  TextField,
} from '@/components';
import { CATALOGUE_COMMODITIES } from '@/data/commodityCatalogue';
import { DISTRICTS } from '@/data/districts';
import { submitCitizenPriceReport } from '@/services/citizenServices/citizenServicesApi';
import { useAuth } from '@/stores/authStore';
import { useTheme } from '@/theme';
import { CitizenPriceReport } from '@/types/citizenServices';

export default function SubmitPriceReportScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { status: authStatus, user } = useAuth();
  const isSignedIn = authStatus === 'authenticated' && user !== null;

  const [commodityId, setCommodityId] = useState(
    CATALOGUE_COMMODITIES[0]?.id ?? 'local-parboiled-rice',
  );
  const [districtId, setDistrictId] = useState(DISTRICTS[0]?.code ?? 'western-area-urban');
  const [marketName, setMarketName] = useState('');
  const [priceText, setPriceText] = useState('');
  const [observationDate, setObservationDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<CitizenPriceReport | null>(null);

  const selectedCommodity =
    CATALOGUE_COMMODITIES.find((c) => c.id === commodityId) ?? CATALOGUE_COMMODITIES[0];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const handleSubmit = async (saveAsDraft: boolean) => {
    if (!isSignedIn || !user) {
      router.push('/auth/sign-in');
      return;
    }
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const parsedPrice = Number.parseFloat(priceText);
      const result = await submitCitizenPriceReport(
        {
          commodityId: selectedCommodity.id,
          commodityName: selectedCommodity.name,
          districtId,
          marketName,
          observedPrice: parsedPrice,
          currencyCode: 'SLE',
          unit: selectedCommodity.unitOfMeasure,
          observationDate,
          description,
          saveAsDraft,
        },
        user.id,
      );
      setSubmitted(result);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to submit price report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Submit a Price Report"
          subtitle="Contribute a market observation for review"
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {!isSignedIn ? (
          <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
            <Text style={[theme.typography.titleMedium, { color: theme.colors.primary }]}>
              Sign In Required for Price Reports
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
              To preserve data accountability, submitting a market price report requires a signed-in
              citizen account. (Public complaints can still be submitted without an account.)
            </Text>
            <PrimaryButton label="Sign In to Continue" onPress={() => router.push('/auth/sign-in')} />
          </AppCard>
        ) : submitted ? (
          <View testID="report-receipt-card">
            <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
            <Badge
              label={submitted.status === 'DRAFT' ? 'Saved as Draft' : 'Pending Review'}
              variant="warning"
            />
            <Text style={[theme.typography.titleMedium, { color: theme.colors.primary }]}>
              Report Recorded
            </Text>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
              Reference: {submitted.referenceCode}
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
              {submitted.commodityName} — NLe {submitted.observedPrice} / {submitted.unit} at{' '}
              {submitted.marketName} ({submitted.observationDate}).
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              Citizen submissions never automatically become verified market prices. Your report
              will be reviewed by an authorized verifier first.
            </Text>
            <SecondaryButton
              label="View My Price Reports"
              variant="outline"
              onPress={() => router.replace('/reports' as Href)}
              leftIcon={<Ionicons name="list-outline" size={18} color={theme.colors.primary} />}
            />
            </AppCard>
          </View>
        ) : (
          <>
            <InlineNotice
              tone="info"
              message="Citizen price reports enter Pending Review and never automatically alter verified market statistics."
            />

            {errorMessage ? <InlineNotice tone="danger" message={errorMessage} /> : null}

            <View style={{ gap: theme.spacing.xs }}>
              <SectionHeader title="Commodity" subtitle={`Unit: ${selectedCommodity.unitOfMeasure}`} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {CATALOGUE_COMMODITIES.slice(0, 12).map((c) => {
                  const selected = c.id === commodityId;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => setCommodityId(c.id)}
                      style={[
                        styles.chip,
                        {
                          borderRadius: theme.radius.full,
                          backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
                          borderColor: selected ? theme.colors.primary : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: selected ? theme.colors.textOnPrimary : theme.colors.textPrimary },
                        ]}
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <SectionHeader title="District" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {DISTRICTS.map((d) => {
                  const selected = d.code === districtId;
                  return (
                    <Pressable
                      key={d.code}
                      onPress={() => setDistrictId(d.code)}
                      style={[
                        styles.chip,
                        {
                          borderRadius: theme.radius.full,
                          backgroundColor: selected ? theme.colors.secondary : theme.colors.surface,
                          borderColor: selected ? theme.colors.secondary : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: selected ? theme.colors.textOnPrimary : theme.colors.textPrimary },
                        ]}
                      >
                        {d.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <TextField
              label="Market or trading location"
              value={marketName}
              onChangeText={setMarketName}
              placeholder="e.g. Freetown Central Market"
            />
            <TextField
              label={`Observed price (NLe per ${selectedCommodity.unitOfMeasure})`}
              value={priceText}
              onChangeText={setPriceText}
              keyboardType="decimal-pad"
              placeholder="e.g. 28.50"
            />
            <TextField
              label="Observation date (YYYY-MM-DD)"
              value={observationDate}
              onChangeText={setObservationDate}
              placeholder="2026-12-02"
            />
            <TextField
              label="Notes or context"
              optional
              value={description}
              onChangeText={setDescription}
              placeholder="Optional details about quality, packaging, or stall type"
              multiline
            />

            <View style={{ gap: theme.spacing.xs }}>
              <PrimaryButton
                label="Submit Report for Review"
                loading={submitting}
                onPress={() => void handleSubmit(false)}
                testID="submit-price-report-btn"
              />
              <SecondaryButton
                label="Save as Draft"
                variant="outline"
                disabled={submitting}
                onPress={() => void handleSubmit(true)}
              />
            </View>
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
});
