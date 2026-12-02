import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface DividerProps {
  spacingVertical?: number;
  style?: StyleProp<ViewStyle>;
}

export const Divider: React.FC<DividerProps> = ({ spacingVertical, style }) => {
  const theme = useTheme();

  return (
    <View
      style={[
        {
          height: 1,
          width: '100%',
          backgroundColor: theme.colors.divider,
          marginVertical: spacingVertical ?? theme.spacing.md,
        },
        style,
      ]}
    />
  );
};
