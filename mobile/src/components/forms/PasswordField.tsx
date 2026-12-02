import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { getPasswordStrength } from '@/features/auth/validation';
import { useTheme } from '@/theme';

import { IconButton } from '../common/IconButton';

import { TextField, TextFieldProps } from './TextField';

export interface PasswordFieldProps extends Omit<TextFieldProps, 'secureTextEntry' | 'rightElement'> {
  isNew?: boolean;
  showStrength?: boolean;
}

const STRENGTH_LABELS = {
  weak: 'Weak — use 8 or more characters with letters and numbers',
  fair: 'Fair — longer passwords are safer',
  strong: 'Strong',
} as const;

export const PasswordField: React.FC<PasswordFieldProps> = ({
  isNew = false,
  showStrength = false,
  value = '',
  ...props
}) => {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);
  const strength = getPasswordStrength(value);
  const strengthColor = {
    weak: theme.colors.danger,
    fair: theme.colors.warning,
    strong: theme.colors.success,
  }[strength];

  return (
    <View>
      <TextField
        {...props}
        value={value}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        textContentType={isNew ? 'newPassword' : 'password'}
        rightElement={
          <IconButton
            icon={
              <Ionicons
                name={visible ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={theme.colors.textSecondary}
              />
            }
            onPress={() => setVisible((current) => !current)}
            accessibilityLabel={`${visible ? 'Hide' : 'Show'} ${props.label.toLowerCase()}`}
          />
        }
      />
      {showStrength && value.length > 0 ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[
            theme.typography.bodySmall,
            { color: strengthColor, marginTop: theme.spacing.xxs },
          ]}
        >
          Password strength: {STRENGTH_LABELS[strength]}
        </Text>
      ) : null}
    </View>
  );
};
