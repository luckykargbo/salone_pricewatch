import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';

import {
  AuthScreen,
  InlineNotice,
  PasswordField,
  PrimaryButton,
  SecondaryButton,
  SelectableRow,
  StatusCard,
  TextField,
} from '@/components';
import { legalLinks } from '@/config/env';
import { resetToHome, startAccountSetup } from '@/features/auth/navigation';
import {
  normalizeEmail,
  normalizeName,
  normalizePhone,
  RegistrationForm,
  validateRegistration,
} from '@/features/auth/validation';
import { useSubmit } from '@/hooks/useSubmit';
import { t } from '@/i18n';
import { AppErrorCode, errorMessage } from '@/services/auth/authErrors';
import { useAppState } from '@/stores/appStore';
import { useAuth } from '@/stores/authStore';
import { useTheme } from '@/theme';

const EMPTY_FORM: RegistrationForm = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  phone: '',
  acceptedTerms: false,
};

export default function CreateAccountScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { enterGuestMode } = useAppState();
  const { status, register } = useAuth();

  const [alreadySignedIn] = useState(status === 'authenticated');
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<ReturnType<typeof validateRegistration>>({});
  const [failure, setFailure] = useState<AppErrorCode | null>(null);
  const [submitting, submit] = useSubmit();

  const update = (patch: Partial<RegistrationForm>) => setForm((prev) => ({ ...prev, ...patch }));

  const handleSubmit = () =>
    submit(async () => {
      const found = validateRegistration(form);
      setErrors(found);
      setFailure(null);
      if (Object.keys(found).length > 0) return;

      const result = await register({
        fullName: normalizeName(form.fullName),
        email: normalizeEmail(form.email),
        password: form.password,
        phone: normalizePhone(form.phone),
      });
      if (!result.ok) {
        setFailure(result.error);
        return;
      }
      update({ password: '', confirmPassword: '' });
      if (result.data.needsVerification) router.replace('/auth/verify-email');
      else startAccountSetup(router);
    });

  const handleGuest = async () => {
    await enterGuestMode();
    resetToHome(router);
  };

  if (alreadySignedIn) {
    return (
      <AuthScreen title="Create Account">
        <StatusCard
          tone="success"
          iconName="checkmark-circle-outline"
          title="You are signed in"
          description="Sign out first to create a different account."
        >
          <PrimaryButton label="Continue" onPress={() => resetToHome(router)} />
        </StatusCard>
      </AuthScreen>
    );
  }

  const hasLegalLinks = legalLinks.terms !== null && legalLinks.privacy !== null;

  return (
    <AuthScreen title="Create Account" subtitle="Free citizen registration">
      {failure ? <InlineNotice tone="danger" message={errorMessage(failure)} /> : null}
      <TextField
        label="Full name"
        value={form.fullName}
        onChangeText={(fullName) => update({ fullName })}
        error={errors.fullName}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        editable={!submitting}
      />
      <TextField
        label="Email address"
        value={form.email}
        onChangeText={(email) => update({ email })}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        editable={!submitting}
      />
      <TextField
        label="Phone number"
        optional
        value={form.phone}
        onChangeText={(phone) => update({ phone })}
        error={errors.phone}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        editable={!submitting}
      />
      <PasswordField
        label="Password"
        isNew
        showStrength
        helperText="At least 8 characters, with a letter and a number."
        value={form.password}
        onChangeText={(password) => update({ password })}
        error={errors.password}
        editable={!submitting}
      />
      <PasswordField
        label="Confirm password"
        isNew
        value={form.confirmPassword}
        onChangeText={(confirmPassword) => update({ confirmPassword })}
        error={errors.confirmPassword}
        editable={!submitting}
      />
      <View>
        <SelectableRow
          type="checkbox"
          label="I agree to the Terms of Use and Privacy Policy"
          selected={form.acceptedTerms}
          onPress={() => update({ acceptedTerms: !form.acceptedTerms })}
          disabled={submitting}
        />
        {errors.acceptedTerms ? (
          <Text
            accessibilityRole="alert"
            style={[theme.typography.bodySmall, { color: theme.colors.danger }]}
          >
            {t(errors.acceptedTerms)}
          </Text>
        ) : null}
        {hasLegalLinks ? (
          <View style={{ marginTop: theme.spacing.xs }}>
            <SecondaryButton
              label="Read Terms of Use"
              variant="ghost"
              onPress={() => void Linking.openURL(legalLinks.terms!).catch(() => undefined)}
            />
            <SecondaryButton
              label="Read Privacy Policy"
              variant="ghost"
              onPress={() => void Linking.openURL(legalLinks.privacy!).catch(() => undefined)}
            />
          </View>
        ) : (
          <InlineNotice
            tone="warning"
            message="The Terms of Use and Privacy Policy have not been published for this development version."
          />
        )}
      </View>
      <PrimaryButton label="Create Account" onPress={handleSubmit} loading={submitting} />
      <SecondaryButton
        label="I Already Have an Account"
        variant="outline"
        onPress={() => router.push('/auth/sign-in')}
        disabled={submitting}
      />
      <SecondaryButton
        label="Continue as Guest"
        variant="subtle"
        onPress={handleGuest}
        disabled={submitting}
        accessibilityHint="Browse public price information without an account"
      />
    </AuthScreen>
  );
}
