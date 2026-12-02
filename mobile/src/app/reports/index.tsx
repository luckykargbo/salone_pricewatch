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
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from '@/components';
import {
  listMyPriceReports,
  withdrawCitizenPriceReport,
} from '@/services/citizenServices/citizenServicesApi';
import { useTheme } from '@/theme';
import { CitizenPriceReport } from '@/types/citizenServices';

export default function MyPriceReportsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [reports, setReports] = useState<CitizenPriceReport[]>([]);

  useEffect(() => {
    let active = true;
    listMyPriceReports().then((items) => {
      if (active) setReports(items);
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

  const handleWithdraw = async (id: string) => {
    const next = await withdrawCitizenPriceReport(id);
    setReports(next);
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="My Price Reports"
          subtitle="Track the verification status of your submissions"
          onBack={handleBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.md, paddingBottom: theme.spacing.xl }}>
        <PrimaryButton
          label="Submit a New Price Report"
          onPress={() => router.push('/reports/submit' as Href)}
          leftIcon={<Ionicons name="add-circle-outline" size={18} color={theme.colors.textOnPrimary} />}
        />

        {reports.length === 0 ? (
          <EmptyState
            iconName="document-text-outline"
            title="No Price Reports Yet"
            description="Submit an observed market price to help expand verified market coverage across Sierra Leone."
          />
        ) : (
          reports.map((report) => (
            <AppCard key={report.id} variant="outlined" style={{ gap: theme.spacing.xs }}>
              <View style={styles.rowBetween}>
                <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                  {report.commodityName}
                </Text>
                <Badge
                  label={report.status.replace(/_/g, ' ')}
                  variant={
                    report.status === 'APPROVED'
                      ? 'success'
                      : report.status === 'WITHDRAWN' || report.status === 'REJECTED'
                        ? 'neutral'
                        : 'warning'
                  }
                />
              </View>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                NLe {report.observedPrice} / {report.unit} • {report.marketName}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Ref: {report.referenceCode} • Observed: {report.observationDate}
              </Text>
              {report.reviewFeedback ? (
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                  Feedback: {report.reviewFeedback}
                </Text>
              ) : null}
              {report.status !== 'WITHDRAWN' &&
              report.status !== 'APPROVED' &&
              report.status !== 'REJECTED' ? (
                <>
                  <Divider spacingVertical={theme.spacing.xxs} />
                  <SecondaryButton
                    label="Withdraw Submission"
                    variant="ghost"
                    onPress={() => void handleWithdraw(report.id)}
                  />
                </>
              ) : null}
            </AppCard>
          ))
        )}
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
