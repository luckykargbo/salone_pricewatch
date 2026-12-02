import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

export interface ScreenContainerProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: Edge[];
  header?: React.ReactNode;
  footer?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  backgroundColor?: string;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  scroll = true,
  padded = true,
  edges = ['top', 'left', 'right'],
  header,
  footer,
  style,
  contentContainerStyle,
  backgroundColor,
}) => {
  const theme = useTheme();
  const bg = backgroundColor ?? theme.colors.background;

  const innerPadding: ViewStyle = padded
    ? {
        paddingHorizontal: theme.layout.screenPaddingHorizontal,
        paddingVertical: theme.layout.screenPaddingVertical,
      }
    : {};

  return (
    <SafeAreaView edges={edges} style={[styles.safeArea, { backgroundColor: bg }, style]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {header}
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.scrollContent,
              innerPadding,
              contentContainerStyle,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.centeredContent, { maxWidth: theme.layout.maxContentWidth }]}>
              {children}
            </View>
          </ScrollView>
        ) : (
          <View style={[styles.flex, innerPadding, contentContainerStyle]}>
            <View style={[styles.flex, styles.centeredContent, { maxWidth: theme.layout.maxContentWidth }]}>
              {children}
            </View>
          </View>
        )}
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  centeredContent: {
    width: '100%',
    alignSelf: 'center',
  },
});
