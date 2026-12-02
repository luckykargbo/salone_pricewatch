import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppCard, Badge, Divider, EmptyState, SectionHeader } from '@/components';
import { useTheme } from '@/theme';
import { ImportantUpdateAlert } from '@/types/dashboard';

import { formatShortDate } from '../utils';

export interface ImportantUpdatesSectionProps {
  items: ImportantUpdateAlert[];
  onViewAll: () => void;
}

export const ImportantUpdatesSection: React.FC<ImportantUpdatesSectionProps> = ({
  items,
  onViewAll,
}) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Important Updates"
        subtitle="Alerts for your district and followed commodities"
        rightElement={
          <Pressable
            onPress={onViewAll}
            accessibilityRole="button"
            accessibilityLabel="View all alerts and updates"
            testID="home-view-all-alerts"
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
          iconName="notifications-outline"
          title="No Price Alerts Yet"
          description="Verified price alerts and district updates will appear here once notification delivery is connected in upcoming phases."
          actionLabel="View Alerts Section"
          onAction={onViewAll}
        />
      ) : (
        <AppCard variant="outlined" style={{ paddingVertical: theme.spacing.xs }}>
          {items.map((alert, idx) => (
            <View key={alert.id}>
              <View style={[styles.alertRow, { paddingVertical: theme.spacing.sm }]}>
                <View style={styles.alertHeader}>
                  <Text
                    style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary, flex: 1 }]}
                  >
                    {alert.title}
                  </Text>
                  {alert.unread ? <Badge label="New" variant="accent" /> : null}
                </View>
                <Text
                  style={[
                    theme.typography.bodySmall,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {alert.body}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textMuted, marginTop: 4 },
                  ]}
                >
                  {formatShortDate(alert.createdAt)}
                </Text>
              </View>
              {idx < items.length - 1 ? <Divider spacingVertical={0} /> : null}
            </View>
          ))}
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
  alertRow: {
    gap: 2,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
