import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatShortDate } from '@/features/home/utils';
import { useTheme } from '@/theme';
import { CatalogueFetchMeta } from '@/types/commodities';

export interface CacheNoticeBannerProps {
  meta: CatalogueFetchMeta | null;
}

export const CacheNoticeBanner: React.FC<CacheNoticeBannerProps> = ({ meta }) => {
  const theme = useTheme();
  if (!meta) return null;

  if (meta.isCached) {
    return (
      <View
        testID="catalogue-cache-banner"
        style={[
          styles.banner,
          {
            backgroundColor: theme.colors.warningSoft,
            borderColor: theme.colors.warning,
            borderRadius: theme.radius.md,
            padding: theme.spacing.sm,
          },
        ]}
      >
        <Ionicons
          name="cloud-offline-outline"
          size={18}
          color={theme.colors.warning}
          style={{ marginRight: theme.spacing.xs }}
        />
        <Text style={[theme.typography.caption, { color: theme.colors.warning, flex: 1 }]}>
          Showing cached catalogue (offline). Last updated:{' '}
          {formatShortDate(meta.lastUpdatedAt)}. Cached prices are not live.
        </Text>
      </View>
    );
  }

  if (!meta.isBackendConnected) {
    return (
      <View
        testID="catalogue-registry-banner"
        style={[
          styles.banner,
          {
            backgroundColor: theme.colors.primarySoft,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.md,
            padding: theme.spacing.sm,
          },
        ]}
      >
        <Ionicons
          name="information-circle-outline"
          size={18}
          color={theme.colors.primary}
          style={{ marginRight: theme.spacing.xs }}
        />
        <Text style={[theme.typography.caption, { color: theme.colors.primary, flex: 1 }]}>
          Browsing the Sierra Leone essential commodity registry. Live market prices will appear
          automatically once verified market feeds connect.
        </Text>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
});
