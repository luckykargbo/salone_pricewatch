import { useRouter } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { goBack } from '@/features/auth/navigation';
import { useTheme } from '@/theme';

import { AppHeader } from '../common/AppHeader';
import { ScreenContainer } from '../common/ScreenContainer';

export interface AuthScreenProps {
  title: string;
  subtitle?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Frame shared by authentication and account screens. */
export const AuthScreen: React.FC<AuthScreenProps> = ({ title, subtitle, footer, children }) => {
  const theme = useTheme();
  const router = useRouter();

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      header={
        <AppHeader
          title={title}
          subtitle={subtitle}
          onBack={() => goBack(router)}
          showBrandAccent
        />
      }
      footer={
        footer ? (
          <View
            style={{
              gap: theme.spacing.xs,
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingVertical: theme.spacing.sm,
              borderTopWidth: 1,
              borderTopColor: theme.colors.divider,
              backgroundColor: theme.colors.surface,
            }}
          >
            {footer}
          </View>
        ) : undefined
      }
    >
      <View style={{ gap: theme.spacing.md, paddingBottom: theme.spacing.lg }}>{children}</View>
    </ScreenContainer>
  );
};
