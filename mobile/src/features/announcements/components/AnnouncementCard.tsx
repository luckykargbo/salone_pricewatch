import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider } from '@/components';
import {
  formatAnnouncementDate,
  getAnnouncementStatusMeta,
  getVerificationStatusMeta,
} from '@/services/announcements/announcementUtils';
import { useTheme } from '@/theme';
import { AnnouncementCategory, GovernmentAnnouncement } from '@/types/announcements';

export interface AnnouncementCardProps {
  announcement: GovernmentAnnouncement;
  category: AnnouncementCategory | null;
  featured?: boolean;
  onPress: () => void;
}

export const AnnouncementCard: React.FC<AnnouncementCardProps> = ({
  announcement,
  category,
  featured = false,
  onPress,
}) => {
  const theme = useTheme();
  const statusMeta = getAnnouncementStatusMeta(announcement.status);
  const verificationMeta = getVerificationStatusMeta(announcement.source.verificationStatus);
  const hasSourceLink = Boolean(
    announcement.source.sourceDocumentUrl || announcement.source.sourceUrl,
  );

  const commodityNames = announcement.commodities.map((c) => c.commodityName).join(', ');

  return (
    <AppCard
      variant={featured ? 'tinted' : 'elevated'}
      onPress={onPress}
      accessibilityLabel={`${announcement.title}. Status: ${statusMeta.label}. Issued by ${announcement.issuingAuthority.name}. ${verificationMeta.label}`}
    >
      <View testID={`announcement-card-${announcement.id}`} style={{ gap: theme.spacing.xs }}>
        <View style={styles.badgeRow}>
          <Badge
            label={statusMeta.label}
            variant={statusMeta.variant}
            leftIcon={<Ionicons name={statusMeta.icon} size={12} color={theme.colors.primary} />}
          />
          <Badge
            label={verificationMeta.label}
            variant={verificationMeta.variant}
            leftIcon={<Ionicons name={verificationMeta.icon} size={12} color={theme.colors.primary} />}
          />
        </View>

        <Text style={[theme.typography.subtitle, { color: theme.colors.primary }]}>
          {announcement.title}
        </Text>

        <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
          {announcement.issuingAuthority.name}
          {category ? ` • ${category.name}` : ''}
        </Text>

        {announcement.summary ? (
          <Text
            style={[theme.typography.bodySmall, { color: theme.colors.textPrimary }]}
            numberOfLines={featured ? 4 : 3}
          >
            {announcement.summary}
          </Text>
        ) : null}

        {commodityNames ? (
          <Text style={[theme.typography.caption, { color: theme.colors.secondary }]}>
            Commodities: {commodityNames}
          </Text>
        ) : null}

        <Divider spacingVertical={theme.spacing.xxs} />

        <View style={styles.footerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              Published: {formatAnnouncementDate(announcement.publicationDate)}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              Effective: {formatAnnouncementDate(announcement.effectiveDate)}
            </Text>
          </View>
          <View style={styles.sourcePill}>
            <Ionicons
              name={hasSourceLink ? 'document-attach-outline' : 'alert-circle-outline'}
              size={14}
              color={hasSourceLink ? theme.colors.secondary : theme.colors.textMuted}
            />
            <Text
              style={[
                theme.typography.caption,
                {
                  color: hasSourceLink ? theme.colors.secondary : theme.colors.textMuted,
                  marginLeft: 4,
                },
              ]}
            >
              {hasSourceLink ? 'Source linked' : 'No source file'}
            </Text>
          </View>
        </View>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
