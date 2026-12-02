import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, Divider } from '@/components';
import { APP_IDENTITY } from '@/constants/app';
import { resetToHome } from '@/features/auth/navigation';
import { useAccount } from '@/stores/accountStore';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';
import { useDrawer } from '@/stores/drawerStore';
import { useTheme } from '@/theme';

interface DrawerMenuItem {
  label: string;
  href: Href;
  icon: keyof typeof Ionicons.glyphMap;
}

interface DrawerSection {
  title: string;
  items: readonly DrawerMenuItem[];
}

const DRAWER_SECTIONS: readonly DrawerSection[] = [
  {
    title: 'Account',
    items: [
      { label: 'My Profile', href: '/(tabs)/profile' as Href, icon: 'person-outline' },
      { label: 'Edit Profile', href: '/account/profile' as Href, icon: 'create-outline' },
      {
        label: 'My Subscriptions',
        href: '/notifications/subscriptions' as Href,
        icon: 'pricetag-outline',
      },
    ],
  },
  {
    title: 'Citizen Services',
    items: [
      { label: 'Submit a Price Report', href: '/reports/submit' as Href, icon: 'add-circle-outline' },
      { label: 'My Reports', href: '/reports' as Href, icon: 'document-text-outline' },
      {
        label: 'Submit a Complaint',
        href: '/complaints/submit' as Href,
        icon: 'chatbox-ellipses-outline',
      },
      { label: 'My Complaints', href: '/complaints' as Href, icon: 'shield-outline' },
    ],
  },
  {
    title: 'Explore',
    items: [
      { label: 'Commodities', href: '/(tabs)/prices' as Href, icon: 'basket-outline' },
      {
        label: 'Price Intelligence',
        href: '/prices/intelligence' as Href,
        icon: 'stats-chart-outline',
      },
      { label: 'Price Forecasts', href: '/prices/forecasts' as Href, icon: 'analytics-outline' },
      { label: 'Explore Markets', href: '/(tabs)/explore' as Href, icon: 'map-outline' },
    ],
  },
  {
    title: 'Information',
    items: [
      {
        label: 'Government Announcements',
        href: '/(tabs)/alerts' as Href,
        icon: 'megaphone-outline',
      },
      { label: 'Notifications', href: '/notifications' as Href, icon: 'notifications-outline' },
      {
        label: 'About Salone PriceWatch',
        href: '/about' as Href,
        icon: 'information-circle-outline',
      },
    ],
  },
  {
    title: 'Preferences',
    items: [
      { label: 'App Settings', href: '/settings' as Href, icon: 'settings-outline' },
      { label: 'Help & Support', href: '/help' as Href, icon: 'help-circle-outline' },
      {
        label: 'Privacy & Security',
        href: '/settings/privacy' as Href,
        icon: 'shield-checkmark-outline',
      },
    ],
  },
];

export const AppDrawerMenu: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isOpen, closeDrawer } = useDrawer();
  const { status, user, signOut } = useAuth();
  const { profile } = useAccount();
  const { enterGuestMode } = useAppState();

  const isSignedIn = status === 'authenticated' && user !== null;

  const handleNavigate = (href: Href) => {
    closeDrawer();
    router.push(href);
  };

  const handleAuthAction = async () => {
    closeDrawer();
    if (isSignedIn) {
      await signOut();
      await enterGuestMode();
      resetToHome(router);
    } else {
      router.push('/auth/sign-in');
    }
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={closeDrawer}
      statusBarTranslucent
    >
      <View style={styles.overlay} testID="app-drawer-menu">
        <View
          style={[
            styles.panel,
            {
              backgroundColor: theme.colors.surface,
              borderRightColor: theme.colors.border,
              paddingTop: Math.max(insets.top, 16),
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          {/* Brand Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[theme.typography.h3, { color: theme.colors.primary }]}>
                {APP_IDENTITY.name}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                {isSignedIn ? profile?.fullName || user.email : 'Guest Citizen Mode'}
              </Text>
            </View>
            <Pressable
              onPress={closeDrawer}
              accessibilityRole="button"
              accessibilityLabel="Close navigation menu"
              testID="drawer-close-button"
              style={[styles.closeButton, { borderRadius: theme.radius.full }]}
            >
              <Ionicons name="close" size={22} color={theme.colors.primary} />
            </Pressable>
          </View>

          <View style={styles.statusRow}>
            <Badge
              label={isSignedIn ? 'Signed In' : 'Guest Mode'}
              variant={isSignedIn ? 'success' : 'primary'}
            />
          </View>

          <Divider spacingVertical={theme.spacing.sm} />

          {/* Scrollable Sections */}
          <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
            {DRAWER_SECTIONS.map((section) => (
              <View key={section.title} style={styles.section}>
                <Text
                  style={[
                    theme.typography.overline,
                    { color: theme.colors.textMuted, marginBottom: 4, paddingHorizontal: 16 },
                  ]}
                >
                  {section.title}
                </Text>
                {section.items.map((item) => (
                  <Pressable
                    key={item.label}
                    onPress={() => handleNavigate(item.href)}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    style={({ pressed }) => [
                      styles.menuRow,
                      {
                        backgroundColor: pressed ? theme.colors.primarySoft : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons name={item.icon} size={20} color={theme.colors.primary} />
                    <Text
                      style={[
                        theme.typography.bodyMedium,
                        { color: theme.colors.textPrimary, marginLeft: 12 },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}
          </ScrollView>

          <Divider spacingVertical={theme.spacing.sm} />

          {/* Account Action */}
          <Pressable
            onPress={() => void handleAuthAction()}
            accessibilityRole="button"
            accessibilityLabel={isSignedIn ? 'Sign Out' : 'Sign In'}
            testID="drawer-auth-action"
            style={({ pressed }) => [
              styles.authAction,
              {
                backgroundColor: pressed ? theme.colors.primarySoft : theme.colors.surfaceMuted,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Ionicons
              name={isSignedIn ? 'log-out-outline' : 'log-in-outline'}
              size={20}
              color={theme.colors.primary}
            />
            <Text
              style={[
                theme.typography.bodyMedium,
                { color: theme.colors.primary, marginLeft: 10 },
              ]}
            >
              {isSignedIn ? 'Sign Out' : 'Sign In'}
            </Text>
          </Pressable>
        </View>

        {/* Backdrop tap to close */}
        <Pressable
          style={styles.backdrop}
          onPress={closeDrawer}
          accessibilityRole="button"
          accessibilityLabel="Close menu backdrop"
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  panel: {
    width: '82%',
    maxWidth: 320,
    borderRightWidth: 1,
  },
  backdrop: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  statusRow: {
    paddingHorizontal: 16,
    marginTop: 8,
    alignItems: 'flex-start',
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: 14,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  authAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    marginHorizontal: 16,
    paddingVertical: 10,
  },
});
