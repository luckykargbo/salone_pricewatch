import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';
import { BadgeVariant } from '@/types';

import { AppCard } from './AppCard';
import { Badge } from './Badge';
import { Divider } from './Divider';
import { SectionHeader } from './SectionHeader';

export interface PlannedCapability {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

export interface PlaceholderSectionViewProps {
  badgeLabel: string;
  badgeVariant?: BadgeVariant;
  iconName: keyof typeof Ionicons.glyphMap;
  headline: string;
  summary: string;
  plannedPhaseLabel: string;
  capabilities: PlannedCapability[];
  footerNote?: string;
  action?: React.ReactNode;
}

export const PlaceholderSectionView: React.FC<PlaceholderSectionViewProps> = ({
  badgeLabel,
  badgeVariant = 'secondary',
  iconName,
  headline,
  summary,
  plannedPhaseLabel,
  capabilities,
  footerNote,
  action,
}) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.md }}>
      <AppCard variant="elevated">
        <View style={styles.heroHeader}>
          <View
            style={[
              styles.heroIcon,
              {
                backgroundColor: theme.colors.primarySoft,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Ionicons name={iconName} size={28} color={theme.colors.primary} />
          </View>
          <View style={styles.heroMeta}>
            <Badge label={badgeLabel} variant={badgeVariant} />
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textMuted, marginTop: theme.spacing.xxs },
              ]}
            >
              {plannedPhaseLabel}
            </Text>
          </View>
        </View>

        <Text
          style={[
            theme.typography.h2,
            { color: theme.colors.primary, marginTop: theme.spacing.md },
          ]}
        >
          {headline}
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          {summary}
        </Text>

        {action ? <View style={{ marginTop: theme.spacing.md }}>{action}</View> : null}
      </AppCard>

      <SectionHeader
        title="Planned Capabilities"
        subtitle="Verified real-world data will populate this section in upcoming phases."
      />

      <AppCard variant="outlined">
        {capabilities.map((item, idx) => (
          <View key={item.title}>
            <View style={styles.capabilityRow}>
              <View
                style={[
                  styles.capabilityIcon,
                  {
                    backgroundColor: theme.colors.secondarySoft,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Ionicons name={item.icon} size={20} color={theme.colors.secondary} />
              </View>
              <View style={styles.capabilityText}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
                  {item.title}
                </Text>
                <Text
                  style={[
                    theme.typography.bodySmall,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {item.description}
                </Text>
              </View>
            </View>
            {idx < capabilities.length - 1 ? <Divider spacingVertical={theme.spacing.sm} /> : null}
          </View>
        ))}
      </AppCard>

      {footerNote ? (
        <AppCard variant="tinted">
          <View style={styles.noteRow}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={theme.colors.primary}
              style={{ marginRight: theme.spacing.xs, marginTop: 1 }}
            />
            <Text style={[theme.typography.bodySmall, styles.noteText, { color: theme.colors.primary }]}>
              {footerNote}
            </Text>
          </View>
        </AppCard>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroIcon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMeta: {
    flex: 1,
    marginLeft: 14,
  },
  capabilityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  capabilityIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  capabilityText: {
    flex: 1,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noteText: {
    flex: 1,
  },
});
