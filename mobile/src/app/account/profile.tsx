import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import {
  AccountGate,
  AccountStepFooter,
  AppCard,
  AuthScreen,
  InlineNotice,
  SecondaryButton,
  SectionHeader,
  SelectableRow,
  TextField,
} from '@/components';
import { getDistrict } from '@/data/districts';
import {
  FieldError,
  normalizeName,
  normalizePhone,
  validateFullName,
  validateLocality,
  validatePhone,
} from '@/features/auth/validation';
import { useAccountStep } from '@/hooks/useAccountStep';
import { LANGUAGES } from '@/i18n';
import { CitizenProfile } from '@/services/account/accountService';
import { errorMessage } from '@/services/auth/authErrors';
import { useTheme } from '@/theme';

function ProfileForm({ profile }: { profile: CitizenProfile }) {
  const theme = useTheme();
  const router = useRouter();
  const step = useAccountStep('profile');

  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [locality, setLocality] = useState(profile.locality ?? '');
  const [language, setLanguage] = useState(profile.language);
  const [errors, setErrors] = useState<Record<'fullName' | 'phone' | 'locality', FieldError>>({
    fullName: null,
    phone: null,
    locality: null,
  });

  const handleSave = () => {
    const found = {
      fullName: validateFullName(fullName),
      phone: validatePhone(phone),
      locality: validateLocality(locality),
    };
    setErrors(found);
    if (found.fullName || found.phone || found.locality) return;
    void step.saveAndAdvance({
      fullName: normalizeName(fullName),
      phone: normalizePhone(phone),
      locality: locality.trim() || null,
      language,
    });
  };

  return (
    <AuthScreen
      title="Your Profile"
      subtitle={step.subtitle}
      footer={<AccountStepFooter {...step} onSave={handleSave} onSkip={step.skip} />}
    >
      {step.failure ? <InlineNotice tone="danger" message={errorMessage(step.failure)} /> : null}
      <TextField
        label="Full name"
        value={fullName}
        onChangeText={setFullName}
        error={errors.fullName}
        autoCapitalize="words"
        autoComplete="name"
      />
      <TextField
        label="Phone number"
        optional
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      {step.isSetup ? null : (
        <SecondaryButton
          label={`District: ${getDistrict(profile.districtCode)?.name ?? 'Not selected'}`}
          variant="outline"
          onPress={() => router.push('/account/district')}
          rightIcon={
            <Ionicons name="chevron-forward" size={18} color={theme.colors.primary} />
          }
        />
      )}
      <TextField
        label="Town or locality"
        optional
        value={locality}
        onChangeText={setLocality}
        error={errors.locality}
        autoCapitalize="words"
      />
      <SectionHeader title="Preferred language" />
      <AppCard variant="outlined">
        {LANGUAGES.map((option) => (
          <SelectableRow
            key={option.code}
            type="radio"
            label={option.label}
            description={option.available ? undefined : 'Planned for a future version'}
            selected={language === option.code}
            onPress={() => setLanguage(option.code)}
            disabled={!option.available}
          />
        ))}
      </AppCard>
    </AuthScreen>
  );
}

export default function ProfileSetupScreen() {
  return (
    <AccountGate
      title="Your Profile"
      purpose="manage your profile"
      iconName="person-outline"
      returnTo="/account/profile"
    >
      {(profile) => <ProfileForm profile={profile} />}
    </AccountGate>
  );
}
