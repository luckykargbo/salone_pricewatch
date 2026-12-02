import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useDrawer } from '@/stores/drawerStore';
import { useTheme } from '@/theme';

import { IconButton } from './IconButton';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  showBrandAccent?: boolean;
  hideMenuButton?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  subtitle,
  onBack,
  rightAction,
  showBrandAccent = false,
  hideMenuButton = false,
}) => {
  const theme = useTheme();
  const { openDrawer } = useDrawer();

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.divider,
        },
      ]}
    >
      {showBrandAccent ? (
        <View style={styles.accentBar}>
          <View style={[styles.accentSegment, { backgroundColor: theme.colors.saloneGreen }]} />
          <View style={[styles.accentSegment, { backgroundColor: theme.colors.saloneWhite }]} />
          <View style={[styles.accentSegment, { backgroundColor: theme.colors.saloneBlue }]} />
        </View>
      ) : null}
      <View
        style={[
          styles.row,
          {
            paddingHorizontal: theme.layout.screenPaddingHorizontal,
            paddingVertical: theme.spacing.sm,
          },
        ]}
      >
        {onBack ? (
          <IconButton
            icon={<Ionicons name="arrow-back" size={22} color={theme.colors.primary} />}
            onPress={onBack}
            accessibilityLabel="Go back"
            style={{ marginRight: theme.spacing.xs, marginLeft: -theme.spacing.xs }}
          />
        ) : !hideMenuButton ? (
          <IconButton
            icon={<Ionicons name="menu-outline" size={24} color={theme.colors.primary} />}
            onPress={openDrawer}
            accessibilityLabel="Open navigation menu"
            style={{ marginRight: theme.spacing.xs, marginLeft: -theme.spacing.xs }}
          />
        ) : null}
        <View style={styles.titleContainer}>
          <Text
            style={[theme.typography.h3, { color: theme.colors.primary }]}
            numberOfLines={1}
            accessibilityRole="header"
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightAction ? <View style={{ marginLeft: theme.spacing.sm }}>{rightAction}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
  },
  accentBar: {
    flexDirection: 'row',
    height: 3,
    width: '100%',
  },
  accentSegment: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
  },
  titleContainer: {
    flex: 1,
  },
});
