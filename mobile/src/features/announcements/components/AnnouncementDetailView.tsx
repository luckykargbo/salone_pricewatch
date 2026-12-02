import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppCard,
  AppHeader,
  Badge,
  Divider,
  ErrorState,
  LoadingIndicator,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { getAnnouncementCategory } from '@/data/announcementCategories';
import { formatLeonePrice } from '@/features/home/utils';
import {
  formatAnnouncementDate,
  getAnnouncementStatusMeta,
  getVerificationStatusMeta,
} from '@/services/announcements/announcementUtils';
import { useTheme } from '@/theme';
import { GovernmentAnnouncement } from '@/types/announcements';

export interface AnnouncementDetailViewProps {
  status: 'loading' | 'ready' | 'not_found' | 'error';
  announcement: GovernmentAnnouncement | null;
  errorMessage: string | null;
  onBack: () => void;
  onRetry: () => void;
  onShare: () => void;
  onOpenSourceUrl: (url: string) => void;
}

export const AnnouncementDetailView: React.FC<AnnouncementDetailViewProps> = ({
  status,
  announcement,
  errorMessage,
  onBack,
  onRetry,
  onShare,
  onOpenSourceUrl,
}) => {
  const theme = useTheme();

  if (status === 'loading') {
    return (
      <ScreenContainer
        scroll={false}
        header={<AppHeader title="Official Announcement" onBack={onBack} showBrandAccent />}
      >
        <LoadingIndicator fullScreen message="Loading announcement details..." />
      </ScreenContainer>
    );
  }

  if (status === 'not_found' || status === 'error' || !announcement) {
    return (
      <ScreenContainer
        scroll={false}
        header={<AppHeader title="Official Announcement" onBack={onBack} showBrandAccent />}
      >
        <View style={styles.centered}>
          <ErrorState
            title={status === 'not_found' ? 'Announcement Not Found' : 'Unable to Load Announcement'}
            description={errorMessage ?? 'This official announcement could not be loaded.'}
            onRetry={status === 'not_found' ? onBack : onRetry}
            retryLabel={status === 'not_found' ? 'Back to Announcements' : 'Try Again'}
          />
        </View>
      </ScreenContainer>
    );
  }

  const category = getAnnouncementCategory(announcement.categoryId);
  const statusMeta = getAnnouncementStatusMeta(announcement.status);
  const verificationMeta = getVerificationStatusMeta(announcement.source.verificationStatus);
  const primarySourceLink =
    announcement.source.sourceDocumentUrl ?? announcement.source.sourceUrl;

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Official Announcement"
          subtitle={announcement.issuingAuthority.name}
          onBack={onBack}
          showBrandAccent
        />
      }
    >
      <View style={{ gap: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {/* A. Announcement Header */}
        <AppCard variant="elevated" style={{ gap: theme.spacing.sm }}>
          <View style={styles.badgeRow}>
            <Badge
              label={statusMeta.label}
              variant={statusMeta.variant}
              leftIcon={<Ionicons name={statusMeta.icon} size={12} color={theme.colors.primary} />}
            />
            <Badge
              label={verificationMeta.label}
              variant={verificationMeta.variant}
              leftIcon={
                <Ionicons name={verificationMeta.icon} size={12} color={theme.colors.primary} />
              }
            />
          </View>

          <Text
            style={[theme.typography.h2, { color: theme.colors.primary }]}
            accessibilityRole="header"
          >
            {announcement.title}
          </Text>

          <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
            Issuing Authority: {announcement.issuingAuthority.name}
          </Text>

          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {category ? `${category.name} • ` : ''}
            Published: {formatAnnouncementDate(announcement.publicationDate)}
            {announcement.referenceNumber ? ` • Ref: ${announcement.referenceNumber}` : ''}
          </Text>

          <View
            style={[
              styles.definitionBox,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderRadius: theme.radius.md,
                padding: theme.spacing.sm,
              },
            ]}
          >
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              {statusMeta.definition}
            </Text>
          </View>

          <SecondaryButton
            label="Share Announcement"
            variant="outline"
            onPress={onShare}
            leftIcon={<Ionicons name="share-outline" size={16} color={theme.colors.primary} />}
            testID="announcement-share-button"
          />
        </AppCard>

        {/* B. Announcement Summary */}
        {announcement.summary ? (
          <View style={{ gap: theme.spacing.xs }}>
            <SectionHeader
              title={announcement.isExplanatorySummary ? 'Explanatory Summary' : 'Official Summary'}
              subtitle={
                announcement.isExplanatorySummary
                  ? 'Plain-language explanation — not the verbatim official text'
                  : 'Summary provided by the official publication'
              }
            />
            <AppCard variant="outlined">
              <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]}>
                {announcement.summary}
              </Text>
            </AppCard>
          </View>
        ) : null}

        {/* C. Full Announcement Content */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader
            title="Full Announcement Content"
            subtitle="Published wording preserved without altering legal or policy meaning"
          />
          <AppCard variant="outlined" style={{ gap: theme.spacing.sm }}>
            {announcement.fullContent ? (
              <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]}>
                {announcement.fullContent}
              </Text>
            ) : (
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                The full published text is not embedded here. Refer to the official source document
                below where available.
              </Text>
            )}
            {primarySourceLink ? (
              <SecondaryButton
                label="Open Official Source Document"
                variant="subtle"
                onPress={() => onOpenSourceUrl(primarySourceLink)}
                leftIcon={
                  <Ionicons name="open-outline" size={16} color={theme.colors.primary} />
                }
                testID="announcement-open-source"
              />
            ) : null}
          </AppCard>
        </View>

        {/* D. Effective Date & Validity */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader title="Effective Date & Validity" />
          <AppCard variant="outlined" style={{ gap: 6 }}>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              Publication date: {formatAnnouncementDate(announcement.publicationDate)}
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
              Approval date: {formatAnnouncementDate(announcement.approvalDate)}
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.primary, fontWeight: '600' }]}>
              Effective date: {formatAnnouncementDate(announcement.effectiveDate)}
            </Text>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
              Expiry date: {formatAnnouncementDate(announcement.expiryDate)}
            </Text>
            {announcement.withdrawalDate ? (
              <Text style={[theme.typography.bodySmall, { color: theme.colors.danger }]}>
                Withdrawal date: {formatAnnouncementDate(announcement.withdrawalDate)}
              </Text>
            ) : null}
          </AppCard>
        </View>

        {/* E. Commodity Information */}
        {announcement.commodities.length > 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <SectionHeader
              title="Affected Commodities"
              subtitle="Announcement reference values only — separate from observed market prices"
            />
            <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
              {announcement.commodities.map((item, idx) => (
                <View key={`${item.commodityName}-${idx}`}>
                  <View style={{ paddingVertical: theme.spacing.sm, gap: 2 }}>
                    <View style={styles.commodityRow}>
                      <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
                        {item.commodityName}
                      </Text>
                      {typeof item.price === 'number' ? (
                        <Text style={[theme.typography.subtitle, { color: theme.colors.textPrimary }]}>
                          {formatLeonePrice(
                            item.price,
                            item.currencyCode === 'SLE' ? 'NLe' : item.currencyCode,
                          )}
                          {item.unit ? ` / ${item.unit}` : ''}
                        </Text>
                      ) : null}
                    </View>
                    {item.specification ? (
                      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                        Specification: {item.specification}
                      </Text>
                    ) : null}
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      Location: {item.applicableLocation ?? 'See geographic scope'} • Effective:{' '}
                      {formatAnnouncementDate(item.effectiveDate ?? announcement.effectiveDate)}
                    </Text>
                  </View>
                  {idx < announcement.commodities.length - 1 ? (
                    <Divider spacingVertical={0} />
                  ) : null}
                </View>
              ))}
            </AppCard>
          </View>
        ) : null}

        {/* F. Geographic Applicability */}
        <View style={{ gap: theme.spacing.xs }}>
          <SectionHeader title="Geographic Applicability" />
          <AppCard variant="outlined">
            {announcement.geographicScope ? (
              <View style={{ gap: 4 }}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.primary }]}>
                  {announcement.geographicScope.label}
                </Text>
                {announcement.geographicScope.areas.length > 0 ? (
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Areas: {announcement.geographicScope.areas.join(', ')}
                  </Text>
                ) : null}
              </View>
            ) : (
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                Geographic applicability is not specified in the available source. National
                applicability is not assumed.
              </Text>
            )}
          </AppCard>
        </View>

        {/* Status History Timeline */}
        {announcement.statusHistory.length > 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <SectionHeader
              title="Status History"
              subtitle="Verified chronological record of status changes and amendments"
            />
            <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
              {announcement.statusHistory.map((entry, idx) => (
                <View key={entry.id}>
                  <View style={{ paddingVertical: theme.spacing.sm, gap: 2 }}>
                    <View style={styles.commodityRow}>
                      <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
                        {entry.status} (v{entry.versionNumber})
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        {formatAnnouncementDate(entry.date)}
                      </Text>
                    </View>
                    <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                      {entry.note}
                    </Text>
                  </View>
                  {idx < announcement.statusHistory.length - 1 ? (
                    <Divider spacingVertical={0} />
                  ) : null}
                </View>
              ))}
            </AppCard>
          </View>
        ) : null}

        {/* G. Source & Verification */}
        <AppCard variant="tinted" style={{ gap: theme.spacing.xs }}>
          <View style={styles.commodityRow}>
            <Text style={[theme.typography.label, { color: theme.colors.primary }]}>
              Source & Verification
            </Text>
            <Badge label={verificationMeta.label} variant={verificationMeta.variant} />
          </View>

          <Text style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}>
            {verificationMeta.description}
          </Text>

          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Source: {announcement.source.sourceTitle ?? 'Not specified in the available source'} •
            Authority: {announcement.source.issuingAuthorityName}
          </Text>

          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            Verified date: {formatAnnouncementDate(announcement.source.verifiedAt)}
          </Text>

          {!primarySourceLink ? (
            <Text
              testID="announcement-missing-source-warning"
              style={[theme.typography.caption, { color: theme.colors.danger }]}
            >
              Warning: No original source URL or document is currently linked; authenticity cannot
              be independently confirmed from this record alone.
            </Text>
          ) : null}
        </AppCard>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  definitionBox: {},
  commodityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
