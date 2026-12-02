import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { lightColors, radius, spacing, typography } from '@/theme';

interface AppErrorBoundaryProps {
  children: React.ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * Application-wide React Error Boundary.
 * Catches unexpected rendering errors without exposing internal stack traces
 * or sensitive diagnostics to citizens.
 */
export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  constructor(props: AppErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    // Log only non-sensitive error name/message in development.
    if (__DEV__) {
      console.warn('[SalonePriceWatch] Caught UI error:', error.name);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View
        style={styles.container}
        accessibilityRole="alert"
        testID="app-error-boundary"
      >
        <View style={styles.card}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.body}>
            Salone PriceWatch encountered an unexpected display problem. Your saved
            account data is safe. Tap below to reload this screen.
          </Text>
          <Pressable
            onPress={this.handleReset}
            accessibilityRole="button"
            accessibilityLabel="Try Again"
            style={styles.button}
          >
            <Text style={styles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: lightColors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: lightColors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: lightColors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    ...typography.titleMedium,
    color: lightColors.primary,
  },
  body: {
    ...typography.bodySmall,
    color: lightColors.textSecondary,
  },
  button: {
    marginTop: spacing.xs,
    backgroundColor: lightColors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  buttonText: {
    ...typography.button,
    color: lightColors.textOnPrimary,
  },
});
