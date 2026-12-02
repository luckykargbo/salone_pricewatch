import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  OnboardingIllustration,
  PrimaryButton,
  SalonePriceWatchLogo,
  SecondaryButton,
} from '@/components';
import { ONBOARDING_SLIDES, OnboardingSlideItem } from '@/constants/app';
import { useAppState } from '@/stores/appStore';
import { useTheme } from '@/theme';

export default function OnboardingScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { completeOnboarding } = useAppState();

  const flatListRef = useRef<FlatList<OnboardingSlideItem>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const isLastSlide = currentIndex === ONBOARDING_SLIDES.length - 1;
  const illustrationSize = Math.min(250, Math.max(170, Math.min(width * 0.62, height * 0.3)));

  const handleFinish = useCallback(async () => {
    await completeOnboarding();
    router.replace('/welcome');
  }, [completeOnboarding, router]);

  const scrollToIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, index));
      flatListRef.current?.scrollToIndex({ index: clamped, animated: true });
      setCurrentIndex(clamped);
    },
    [],
  );

  const handleMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const nextIndex = Math.round(offsetX / Math.max(1, width));
      if (nextIndex >= 0 && nextIndex < ONBOARDING_SLIDES.length) {
        setCurrentIndex(nextIndex);
      }
    },
    [width],
  );

  const renderSlide = useCallback(
    ({ item }: ListRenderItemInfo<OnboardingSlideItem>) => (
      <View
        style={[
          styles.slide,
          {
            width,
            paddingHorizontal: theme.spacing.xl,
          },
        ]}
      >
        <View style={styles.illustrationWrapper}>
          <OnboardingIllustration slideId={item.id} size={illustrationSize} />
        </View>

        <View style={styles.copyWrapper}>
          <Text
            style={[
              theme.typography.caption,
              styles.eyebrow,
              { color: theme.colors.secondary },
            ]}
          >
            {item.eyebrow}
          </Text>
          <Text
            style={[
              theme.typography.h1,
              styles.title,
              { color: theme.colors.primary, marginTop: theme.spacing.xs },
            ]}
            accessibilityRole="header"
          >
            {item.title}
          </Text>
          <Text
            style={[
              theme.typography.body,
              styles.description,
              { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
            ]}
          >
            {item.description}
          </Text>
        </View>
      </View>
    ),
    [illustrationSize, theme, width],
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      edges={['top', 'bottom', 'left', 'right']}
    >
      {/* Top bar with compact brand mark and Skip button */}
      <View
        style={[
          styles.topBar,
          {
            paddingHorizontal: theme.layout.screenPaddingHorizontal,
            paddingVertical: theme.spacing.sm,
          },
        ]}
      >
        <SalonePriceWatchLogo size={34} variant="full" />
        {!isLastSlide ? (
          <Pressable
            onPress={handleFinish}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            hitSlop={8}
            style={[
              styles.skipButton,
              { minHeight: theme.layout.minTouchTarget, minWidth: theme.layout.minTouchTarget },
            ]}
          >
            <Text style={[theme.typography.label, { color: theme.colors.textSecondary }]}>Skip</Text>
          </Pressable>
        ) : (
          <View style={{ minWidth: theme.layout.minTouchTarget }} />
        )}
      </View>

      {/* Horizontal pager */}
      <FlatList
        ref={flatListRef}
        data={ONBOARDING_SLIDES}
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        style={styles.pager}
      />

      {/* Indicators & Action Controls */}
      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: theme.layout.screenPaddingHorizontal,
            paddingBottom: theme.spacing.lg,
            paddingTop: theme.spacing.md,
          },
        ]}
      >
        <View
          style={[styles.dotsRow, { marginBottom: theme.spacing.lg }]}
          accessible
          accessibilityLabel={`Step ${currentIndex + 1} of ${ONBOARDING_SLIDES.length}`}
        >
          {ONBOARDING_SLIDES.map((slide, index) => {
            const active = index === currentIndex;
            return (
              <Pressable
                key={slide.id}
                onPress={() => scrollToIndex(index)}
                accessibilityRole="button"
                accessibilityLabel={`Go to slide ${index + 1}: ${slide.title}`}
                hitSlop={8}
                style={[
                  styles.dot,
                  {
                    width: active ? 28 : 8,
                    backgroundColor: active ? theme.colors.primary : theme.colors.borderStrong,
                    borderRadius: theme.radius.full,
                  },
                ]}
              />
            );
          })}
        </View>

        <View style={[styles.actionsRow, { gap: theme.spacing.sm }]}>
          {currentIndex > 0 ? (
            <SecondaryButton
              label="Back"
              variant="outline"
              fullWidth={false}
              onPress={() => scrollToIndex(currentIndex - 1)}
              leftIcon={<Ionicons name="arrow-back" size={18} color={theme.colors.primary} />}
              style={styles.backButton}
            />
          ) : null}

          <View style={styles.primaryActionFlex}>
            {isLastSlide ? (
              <PrimaryButton
                label="Get Started"
                onPress={handleFinish}
                rightIcon={
                  <Ionicons name="arrow-forward" size={18} color={theme.colors.textOnPrimary} />
                }
              />
            ) : (
              <PrimaryButton
                label="Next"
                onPress={() => scrollToIndex(currentIndex + 1)}
                rightIcon={
                  <Ionicons name="arrow-forward" size={18} color={theme.colors.textOnPrimary} />
                }
              />
            )}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  pager: {
    flex: 1,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustrationWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  copyWrapper: {
    alignItems: 'center',
    maxWidth: 420,
  },
  eyebrow: {
    textAlign: 'center',
    letterSpacing: 1,
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
  },
  footer: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    minWidth: 108,
  },
  primaryActionFlex: {
    flex: 1,
  },
});
