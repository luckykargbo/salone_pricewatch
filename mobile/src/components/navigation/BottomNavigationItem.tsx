import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface BottomNavigationItemProps {
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  activeIconName: keyof typeof Ionicons.glyphMap;
  isFocused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
}

export const BottomNavigationItem: React.FC<BottomNavigationItemProps> = ({
  label,
  iconName,
  activeIconName,
  isFocused,
  onPress,
  onLongPress,
  accessibilityLabel,
  testID,
}) => {
  const theme = useTheme();
  const tintColor = isFocused ? theme.colors.tabActive : theme.colors.tabInactive;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={({ pressed }) => [
        styles.container,
        {
          minHeight: theme.layout.minTouchTarget + 8,
          opacity: pressed ? 0.78 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconPill,
          {
            backgroundColor: isFocused ? theme.colors.primarySoft : 'transparent',
            borderRadius: theme.radius.full,
          },
        ]}
      >
        <Ionicons
          name={isFocused ? activeIconName : iconName}
          size={21}
          color={tintColor}
        />
      </View>
      <Text
        style={[
          theme.typography.caption,
          {
            color: tintColor,
            fontWeight: isFocused ? theme.fontWeights.bold : theme.fontWeights.medium,
            marginTop: 2,
          },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
