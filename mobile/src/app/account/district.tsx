import React, { useState } from 'react';

import {
  AccountGate,
  AccountStepFooter,
  AppCard,
  AuthScreen,
  EmptyState,
  InlineNotice,
  SearchInput,
  SecondaryButton,
  SectionHeader,
  SelectableRow,
} from '@/components';
import { GEOGRAPHY_STATUS, getDistrict, PROVINCES, searchDistricts } from '@/data/districts';
import { useAccountStep } from '@/hooks/useAccountStep';
import { t } from '@/i18n';
import { CitizenProfile } from '@/services/account/accountService';
import { errorMessage } from '@/services/auth/authErrors';

function DistrictForm({ profile }: { profile: CitizenProfile }) {
  const step = useAccountStep('district');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(profile.districtCode);
  const [missing, setMissing] = useState(false);

  const matches = searchDistricts(query);
  const selectedName = getDistrict(selected)?.name;

  const select = (code: string | null) => {
    setSelected(code);
    setMissing(false);
  };

  const handleSave = () => {
    // Outside setup, saving an empty selection deliberately clears the preference.
    if (!selected && step.isSetup) {
      setMissing(true);
      return;
    }
    void step.saveAndAdvance({ districtCode: selected });
  };

  return (
    <AuthScreen
      title="Your District"
      subtitle={step.subtitle}
      footer={<AccountStepFooter {...step} onSave={handleSave} onSkip={step.skip} />}
    >
      {step.failure ? <InlineNotice tone="danger" message={errorMessage(step.failure)} /> : null}
      {missing ? <InlineNotice tone="danger" message={t('validation.district.required')} /> : null}
      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search districts or provinces"
        accessibilityLabel="Search districts"
      />
      <InlineNotice
        tone={selectedName ? 'success' : 'info'}
        message={selectedName ? `Selected: ${selectedName}` : 'No district selected'}
      />
      {selected ? (
        <SecondaryButton label="Clear Selection" variant="ghost" onPress={() => select(null)} />
      ) : null}
      {matches.length === 0 ? (
        <EmptyState
          iconName="search-outline"
          title="No matching district"
          description="Check the spelling or clear the search."
          actionLabel="Clear Search"
          onAction={() => setQuery('')}
        />
      ) : (
        PROVINCES.map((province) => {
          const districts = matches.filter((item) => item.provinceCode === province.code);
          if (districts.length === 0) return null;
          return (
            <AppCard key={province.code} variant="outlined">
              <SectionHeader title={province.name} />
              {districts.map((district) => (
                <SelectableRow
                  key={district.code}
                  type="radio"
                  label={district.name}
                  selected={selected === district.code}
                  onPress={() => select(district.code)}
                />
              ))}
            </AppCard>
          );
        })
      )}
      {GEOGRAPHY_STATUS.districtsVerifiedAgainstPrimarySource ? null : (
        <InlineNotice
          tone="warning"
          message="This district list is awaiting confirmation against official records. Localities and markets will be added once verified."
        />
      )}
    </AuthScreen>
  );
}

export default function DistrictScreen() {
  return (
    <AccountGate
      title="Your District"
      purpose="save your district"
      iconName="location-outline"
      returnTo="/account/district"
    >
      {(profile) => <DistrictForm profile={profile} />}
    </AccountGate>
  );
}
