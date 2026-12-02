import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { APP_IDENTITY } from '@/constants/app';
import { useTheme } from '@/theme';

export interface SalonePriceWatchLogoProps {
  size?: number;
  variant?: 'mark' | 'full' | 'stacked';
  inverted?: boolean;
  showTagline?: boolean;
}

export const SalonePriceWatchLogo: React.FC<SalonePriceWatchLogoProps> = ({
  size = 56,
  variant = 'mark',
  inverted = false,
  showTagline = false,
}) => {
  const theme = useTheme();
  const titleColor = inverted ? theme.colors.textInverse : theme.colors.primary;
  const subColor = inverted ? 'rgba(255,255,255,0.78)' : theme.colors.textSecondary;

  const mark = (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${APP_IDENTITY.name} emblem`}
    >
      <Defs>
        <LinearGradient id="spwNavyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#163864" />
          <Stop offset="100%" stopColor="#091A31" />
        </LinearGradient>
        <LinearGradient id="spwGoldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#E5A93B" />
          <Stop offset="100%" stopColor="#C98A1A" />
        </LinearGradient>
      </Defs>

      {/* Civic rounded emblem */}
      <Rect x="4" y="4" width="88" height="88" rx="22" fill="url(#spwNavyGrad)" />
      <Rect
        x="6"
        y="6"
        width="84"
        height="84"
        rx="20"
        fill="none"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
      />

      {/* Subtle Sierra Leone tricolour civic ribbon at top */}
      <Rect x="22" y="16" width="17" height="4" rx="2" fill="#1EB53A" />
      <Rect x="40" y="16" width="16" height="4" rx="2" fill="#FFFFFF" />
      <Rect x="57" y="16" width="17" height="4" rx="2" fill="#0072C6" />

      {/* Price monitoring bars (abstract market analytics) */}
      <Rect x="22" y="54" width="11" height="22" rx="3.5" fill="#149E9C" opacity="0.72" />
      <Rect x="37" y="45" width="11" height="31" rx="3.5" fill="#149E9C" />
      <Rect x="52" y="50" width="11" height="26" rx="3.5" fill="#1E6091" />
      <Rect x="67" y="37" width="11" height="39" rx="3.5" fill="url(#spwGoldGrad)" />

      {/* Precision trend line & observation node */}
      <Path
        d="M27.5 46 L42.5 36 L57.5 41 L72.5 28"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx="72.5" cy="28" r="4.5" fill="#E5A93B" stroke="#FFFFFF" strokeWidth="2" />
    </Svg>
  );

  if (variant === 'mark') {
    return mark;
  }

  if (variant === 'stacked') {
    return (
      <View style={styles.stackedContainer}>
        {mark}
        <Text
          style={[
            theme.typography.h2,
            styles.stackedTitle,
            { color: titleColor, marginTop: theme.spacing.md },
          ]}
        >
          {APP_IDENTITY.name}
        </Text>
        {showTagline ? (
          <Text
            style={[
              theme.typography.bodySmall,
              styles.stackedTagline,
              { color: subColor, marginTop: theme.spacing.xxs },
            ]}
          >
            {APP_IDENTITY.tagline}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.rowContainer}>
      {mark}
      <View style={[styles.textBlock, { marginLeft: theme.spacing.sm }]}>
        <Text style={[theme.typography.h3, { color: titleColor }]}>{APP_IDENTITY.name}</Text>
        {showTagline ? (
          <Text style={[theme.typography.caption, { color: subColor, marginTop: 2 }]}>
            {APP_IDENTITY.tagline}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stackedContainer: {
    alignItems: 'center',
  },
  stackedTitle: {
    textAlign: 'center',
  },
  stackedTagline: {
    textAlign: 'center',
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textBlock: {
    flexShrink: 1,
  },
});
