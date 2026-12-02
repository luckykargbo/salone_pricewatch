import React from 'react';

import { PrimaryButton } from '../common/PrimaryButton';
import { SecondaryButton } from '../common/SecondaryButton';

export interface AccountStepFooterProps {
  saveLabel: string;
  submitting: boolean;
  isSetup: boolean;
  onSave: () => void;
  onSkip: () => void;
}

export const AccountStepFooter: React.FC<AccountStepFooterProps> = ({
  saveLabel,
  submitting,
  isSetup,
  onSave,
  onSkip,
}) => (
  <>
    <PrimaryButton label={saveLabel} onPress={onSave} loading={submitting} />
    {isSetup ? (
      <SecondaryButton
        label="Skip for Now"
        variant="ghost"
        onPress={onSkip}
        disabled={submitting}
      />
    ) : null}
  </>
);
