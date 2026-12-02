import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider, EmptyState, SectionHeader } from '@/components';
import { useTheme } from '@/theme';
import { BadgeVariant } from '@/types';
import { AnnouncementStatus, OfficialAnnouncementSummary } from '@/types/dashboard';

import { formatShortDate } from '../utils';

export interface OfficialAnnouncementsSectionProps {
  items: OfficialAnnouncementSummary[];
  onViewAll: () => void;
  onSelectAnnouncement: (item: OfficialAnnouncementSummary) => void;
}

function getAnnouncementStatusMeta(status: AnnouncementStatus): {
  label: string;
  variant: BadgeVariant;
} {
  switch (status) {
    case 'PROPOSED':
      return { label: 'Proposed (Not Approved)', variant: 'warning' };
    case 'APPROVED':
      return { label: 'Approved', variant: 'primary' };
    case 'EFFECTIVE':
      return { label: 'Effective', variant: 'success' };
    case 'ARCHIVED':
      return { label: 'Archived', variant: 'neutral' };
  }
}

export const OfficialAnnouncementsSection: React.FC<OfficialAnnouncementsSectionProps> = ({
  items,
  onViewAll,
  onSelectAnnouncement,
}) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Official Announcements"
        subtitle="Verified notices from authorized government institutions"
        rightElement={
          <Pressable
            onPress={onViewAll}
            accessibilityRole="button"
            accessibilityLabel="View all official announcements"
            testID="home-view-all-announcements"
            hitSlop={8}
            style={styles.viewAllButton}
          >
            <Text style={[theme.typography.label, { color: theme.colors.secondary }]}>View All</Text>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={theme.colors.secondary}
              style={{ marginLeft: 2 }}
            />
          </Pressable>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          iconName="megaphone-outline"
          title="No Official Announcements Yet"
          description="Verified government price notices will appear here when published by authorized institutions. Proposed changes are always separated from approved or effective prices."
          actionLabel="Open Alerts Centre"
          onAction={onViewAll}
        />
      ) : (
        <AppCard variant="elevated" style={{ paddingVertical: theme.spacing.xs }}>
          {items.map((item, idx) => {
            const statusMeta = getAnnouncementStatusMeta(item.status);
            return (
              <View key={item.id}>
                <Pressable
                  onPress={() => onSelectAnnouncement(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}. Status: ${statusMeta.label}. Issued by ${item.issuingAuthority}`}
                  style={({ pressed }) => [
                    styles.itemRow,
                    {
                      paddingVertical: theme.spacing.sm,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <View style={styles.badgeLine}>
                    <Badge label={statusMeta.label} variant={statusMeta.variant} />
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      {formatShortDate(item.announcedAt)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      theme.typography.subtitle,
                      { color: theme.colors.primary, marginTop: theme.spacing.xs },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[
                      theme.typography.bodySmall,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    {item.issuingAuthority}
                  </Text>
                  {item.effectiveDate ? (
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.secondary, marginTop: 4 },
                      ]}
                    >
                      Effective date: {formatShortDate(item.effectiveDate)}
                    </Text>
                  ) : null}
                </Pressable>
                {idx < items.length - 1 ? <Divider spacingVertical={0} /> : null}
              </View>
            );
          })}
        </AppCard>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 4,
  },
  itemRow: {
    minHeight: 44,
  },
  badgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
