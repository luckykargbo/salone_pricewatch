import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';

import {
  AccountGate,
  AccountStepFooter,
  AppCard,
  AuthScreen,
  InlineNotice,
  SectionHeader,
  SelectableRow,
} from '@/components';
import {
  COMMODITY_CATALOGUE_IS_SAMPLE,
  COMMODITY_CATEGORIES,
  toggleCommodity,
} from '@/data/commodities';
import { useAccountStep } from '@/hooks/useAccountStep';
import { CitizenProfile } from '@/services/account/accountService';
import { errorMessage } from '@/services/auth/authErrors';
import { useTheme } from '@/theme';

function CommodityForm({ profile }: { profile: CitizenProfile }) {
  const theme = useTheme();
  const step = useAccountStep('commodities');
  const [selected, setSelected] = useState(profile.commodityIds);

  return (
    <AuthScreen
      title="Commodities to Follow"
      subtitle={step.subtitle}
      footer={
        <AccountStepFooter
          {...step}
          onSave={() => void step.saveAndAdvance({ commodityIds: selected })}
          onSkip={step.skip}
        />
      }
    >
      {step.failure ? <InlineNotice tone="danger" message={errorMessage(step.failure)} /> : null}
      {COMMODITY_CATALOGUE_IS_SAMPLE ? (
        <InlineNotice
          tone="info"
          message="Sample catalogue for development. The official catalogue will replace it."
        />
      ) : null}
      <SectionHeader
        title="What do you want to follow?"
        subtitle={`${selected.length} selected. Choose as many as you like.`}
      />
      {COMMODITY_CATEGORIES.map((category) => (
        <AppCard key={category.id} variant="outlined">
          <SectionHeader
            title={category.name}
            rightElement={
              <Ionicons name={category.icon} size={20} color={theme.colors.secondary} />
            }
          />
          {category.commodities.map((commodity) => (
            <SelectableRow
              key={commodity.id}
              type="checkbox"
              label={commodity.name}
              selected={selected.includes(commodity.id)}
              onPress={() => setSelected((prev) => toggleCommodity(prev, commodity.id))}
            />
          ))}
        </AppCard>
      ))}
    </AuthScreen>
  );
}

export default function CommoditiesScreen() {
  return (
    <AccountGate
      title="Commodities to Follow"
      purpose="follow commodities"
      iconName="heart-outline"
      returnTo="/account/commodities"
    >
      {(profile) => <CommodityForm profile={profile} />}
    </AccountGate>
  );
}
