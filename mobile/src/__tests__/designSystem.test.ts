import { APP_IDENTITY, ONBOARDING_SLIDES, TAB_ITEMS } from '@/constants/app';
import { darkColors, layout, lightColors, radius, spacing, typography } from '@/theme';

describe('Phase 1 Design System & Navigation Constants', () => {
  it('defines Salone PriceWatch identity and brand statement', () => {
    expect(APP_IDENTITY.name).toBe('Salone PriceWatch');
    expect(APP_IDENTITY.slug).toBe('salone-pricewatch');
    expect(APP_IDENTITY.tagline).toBe('Know the price. Understand the change. Stay informed.');
  });

  it('defines matching light and dark theme token sets', () => {
    expect(Object.keys(lightColors).sort()).toEqual(Object.keys(darkColors).sort());
    expect(lightColors.primary).toBe('#0F294A');
    expect(lightColors.secondary).toBe('#0D7C7B');
    expect(lightColors.accent).toBe('#C98A1A');
  });

  it('enforces accessible touch targets and complete scales', () => {
    expect(layout.minTouchTarget).toBeGreaterThanOrEqual(44);
    expect(spacing.md).toBe(16);
    expect(radius.md).toBe(12);
    expect(typography.h1.fontSize).toBeGreaterThan(typography.body.fontSize ?? 0);
  });

  it('defines exactly 3 onboarding slides with required copy', () => {
    expect(ONBOARDING_SLIDES).toHaveLength(3);
    expect(ONBOARDING_SLIDES.map((s) => s.title)).toEqual([
      'Know What Things Cost',
      'Never Miss Important Updates',
      'Understand Price Changes',
    ]);
  });

  it('defines all 5 primary bottom navigation destinations', () => {
    expect(TAB_ITEMS).toHaveLength(5);
    expect(TAB_ITEMS.map((t) => t.name)).toEqual([
      'home',
      'prices',
      'explore',
      'alerts',
      'profile',
    ]);
  });
});
