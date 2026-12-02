import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  InlineNotice,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  SelectableRow,
  TextField,
} from '@/components';
import { DISTRICTS } from '@/data/districts';
import { submitPublicComplaint } from '@/services/citizenServices/citizenServicesApi';
import { useAuth } from '@/stores/authStore';
import { useTheme } from '@/theme';
import { ComplaintReceipt, DEFAULT_COMPLAINT_CATEGORIES } from '@/types/citizenServices';

export default function SubmitComplaintScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();

  const [categoryId, setCategoryId] = useState(DEFAULT_COMPLAINT_CATEGORIES[0].id);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [districtId, setDistrictId] = useState(DISTRICTS[0]?.code ?? 'western-area-urban');
  const [locationName, setLocationName] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedPriceText, setExpectedPriceText] = useState('');
  const [actualPriceText, setActualPriceText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ComplaintReceipt | null>(null);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const expected = expectedPriceText.trim() ? Number.parseFloat(expectedPriceText) : null;
      const actual = actualPriceText.trim() ? Number.parseFloat(actualPriceText) : null;
      const created = await submitPublicComplaint(
        {
          categoryId,
          subject,
          description,
          districtId,
          locationName,
          incidentDate,
          expectedPrice: expected,
          actualPrice: actual,
          contactEmail: isAnonymous ? undefined : contactEmail,
          contactPhone: isAnonymous ? undefined : contactPhone,
          isAnonymous,
        },
        user?.id ?? null,
      );
      setReceipt(created);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to submit complaint right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Submit a Complaint"
          subtitle="Open to all citizens — no account required"
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {receipt ? (
          <View testID="complaint-receipt">
            <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
            <Badge label={`Status: ${receipt.status}`} variant="warning" />
            <Text style={[theme.typography.titleMedium, { color: theme.colors.primary }]}>
              Complaint Submitted
            </Text>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
              Reference Number: {receipt.referenceCode}
            </Text>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.secondary }]}>
              Private Tracking Code: {receipt.trackingToken}
            </Text>
            <Divider spacingVertical={theme.spacing.xxs} />
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
              Category: {receipt.categoryName}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {receipt.trackingInstructions}
            </Text>
            <SecondaryButton
              label="Track or View My Complaints"
              variant="outline"
              onPress={() => router.replace('/complaints' as Href)}
              leftIcon={<Ionicons name="search-outline" size={18} color={theme.colors.primary} />}
            />
            </AppCard>
          </View>
        ) : (
          <>
            <InlineNotice
              tone="info"
              message="Both guest and registered citizens can submit complaints. Submissions are reviewed neutrally and do not automatically confirm wrongdoing."
            />

            {errorMessage ? <InlineNotice tone="danger" message={errorMessage} /> : null}

            <View style={{ gap: theme.spacing.xs }}>
              <SectionHeader title="Complaint Category" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {DEFAULT_COMPLAINT_CATEGORIES.map((cat) => {
                  const selected = cat.id === categoryId;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setCategoryId(cat.id)}
                      testID={`complaint-cat-${cat.id}`}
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
                        {cat.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <TextField
              label="Subject"
              value={subject}
              onChangeText={setSubject}
              placeholder="Short summary of your complaint"
            />
            <TextField
              label="Detailed description"
              value={description}
              onChangeText={setDescription}
              placeholder="Describe what happened, prices observed, and any relevant details"
              multiline
            />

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
              label="Market, business or location"
              optional
              value={locationName}
              onChangeText={setLocationName}
              placeholder="e.g. Lumley Market, Fuel Station"
            />
            <TextField
              label="Date of incident (YYYY-MM-DD)"
              value={incidentDate}
              onChangeText={setIncidentDate}
            />
            <TextField
              label="Expected or posted price (NLe)"
              optional
              value={expectedPriceText}
              onChangeText={setExpectedPriceText}
              keyboardType="decimal-pad"
            />
            <TextField
              label="Actual price paid or observed (NLe)"
              optional
              value={actualPriceText}
              onChangeText={setActualPriceText}
              keyboardType="decimal-pad"
            />

            <AppCard variant="outlined">
              <SelectableRow
                type="checkbox"
                label="Submit anonymously"
                description="Your account identity and contact details will not be attached. Note: infrastructure logs may still record technical request metadata."
                selected={isAnonymous}
                onPress={() => setIsAnonymous((v) => !v)}
              />
            </AppCard>

            {!isAnonymous ? (
              <>
                <TextField
                  label="Contact email (for status updates)"
                  optional
                  value={contactEmail}
                  onChangeText={setContactEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <TextField
                  label="Contact telephone number"
                  optional
                  value={contactPhone}
                  onChangeText={setContactPhone}
                  keyboardType="phone-pad"
                />
              </>
            ) : null}

            <PrimaryButton
              label="Submit Complaint"
              loading={submitting}
              onPress={() => void handleSubmit()}
              testID="submit-complaint-btn"
            />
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
