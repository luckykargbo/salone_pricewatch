import React from 'react';

import { AppHeader, PlaceholderSectionView, ScreenContainer } from '@/components';

export default function ExploreScreen() {
  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Explore Sierra Leone"
          subtitle="Districts, Towns & Registered Markets"
          showBrandAccent
        />
      }
    >
      <PlaceholderSectionView
        badgeLabel="Geographic Discovery"
        badgeVariant="secondary"
        iconName="map-outline"
        headline="Explore Prices by District & Market"
        summary="Citizens will interactively explore commodity price observations across all provinces, districts, towns, and verified market observation locations in Sierra Leone."
        plannedPhaseLabel="Phase 1 Destination • Interactive map & spatial records arrive in upcoming phases"
        capabilities={[
          {
            icon: 'location-outline',
            title: 'National District Coverage',
            description:
              'Filter and inspect market price records across all districts and provinces of Sierra Leone.',
          },
          {
            icon: 'storefront-outline',
            title: 'Registered Market Profiles',
            description:
              'Select a verified market location to inspect its latest observed prices and update dates.',
          },
          {
            icon: 'layers-outline',
            title: 'Regional Price Comparison',
            description:
              'Understand geographic price differences across coastal, urban, and provincial trading centres.',
          },
        ]}
        footerNote="No invented market coordinates or synthetic spatial price records are shown in Phase 1."
      />
    </ScreenContainer>
  );
}
