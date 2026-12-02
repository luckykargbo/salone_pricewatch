import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export interface SwitchRowProps {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export const SwitchRow: React.FC<SwitchRowProps> = ({
  label,
  description,
  value,
  onValueChange,
}) => {
  const theme = useTheme();

  return (
    <View style={[styles.row, { minHeight: theme.layout.minTouchTarget }]}>
      <View style={[styles.text, { marginRight: theme.spacing.sm }]}>
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.textPrimary }]}>
          {label}
        </Text>
        <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
          {description}
        </Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        accessibilityHint={description}
        trackColor={{ true: theme.colors.secondary, false: theme.colors.borderStrong }}
        thumbColor={theme.colors.saloneWhite}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    flex: 1,
  },
});
