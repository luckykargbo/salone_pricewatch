import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { OnboardingSlideItem } from '@/constants/app';

interface OnboardingIllustrationProps {
  slideId: OnboardingSlideItem['id'];
  size?: number;
}

export const OnboardingIllustration: React.FC<OnboardingIllustrationProps> = ({
  slideId,
  size = 240,
}) => {
  if (slideId === 'know-prices') {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 260 240"
        accessible
        accessibilityRole="image"
        accessibilityLabel="Illustration of commodity price information displayed on a smartphone"
      >
        <Defs>
          <LinearGradient id="bgSoft1" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#EBF1F8" />
            <Stop offset="100%" stopColor="#E6F5F5" />
          </LinearGradient>
        </Defs>

        {/* Soft ambient backdrop */}
        <Circle cx="130" cy="122" r="96" fill="url(#bgSoft1)" />
        <Circle cx="204" cy="56" r="14" fill="#FDF4E3" />
        <Circle cx="52" cy="178" r="10" fill="#DCE3EC" />

        {/* Smartphone frame */}
        <Rect x="74" y="24" width="112" height="192" rx="22" fill="#0F294A" />
        <Rect x="82" y="34" width="96" height="172" rx="15" fill="#FFFFFF" />
        <Rect x="114" y="29" width="32" height="4" rx="2" fill="#2A4A73" />

        {/* Subtle Sierra Leone accent ribbon inside app header */}
        <Rect x="92" y="46" width="22" height="4" rx="2" fill="#1EB53A" />
        <Rect x="116" y="46" width="18" height="4" rx="2" fill="#DCE3EC" />
        <Rect x="136" y="46" width="22" height="4" rx="2" fill="#0072C6" />

        {/* Abstract search bar */}
        <Rect x="92" y="58" width="76" height="16" rx="8" fill="#EFF3F8" />
        <Circle cx="101" cy="66" r="3.5" stroke="#0D7C7B" strokeWidth="1.8" fill="none" />

        {/* Abstract commodity cards (no fabricated prices) */}
        <Rect x="92" y="84" width="76" height="32" rx="8" fill="#F7F9FC" stroke="#DCE3EC" strokeWidth="1.2" />
        <Rect x="98" y="92" width="16" height="16" rx="5" fill="#E6F5F5" />
        <Rect x="119" y="94" width="30" height="5" rx="2.5" fill="#0F294A" />
        <Rect x="119" y="103" width="20" height="4" rx="2" fill="#94A3B8" />
        <Rect x="150" y="96" width="12" height="8" rx="4" fill="#0D7C7B" />

        <Rect x="92" y="124" width="76" height="32" rx="8" fill="#F7F9FC" stroke="#DCE3EC" strokeWidth="1.2" />
        <Rect x="98" y="132" width="16" height="16" rx="5" fill="#FDF4E3" />
        <Rect x="119" y="134" width="28" height="5" rx="2.5" fill="#0F294A" />
        <Rect x="119" y="143" width="22" height="4" rx="2" fill="#94A3B8" />
        <Rect x="150" y="136" width="12" height="8" rx="4" fill="#C98A1A" />

        <Rect x="92" y="164" width="76" height="30" rx="8" fill="#F7F9FC" stroke="#DCE3EC" strokeWidth="1.2" />
        <Rect x="98" y="171" width="16" height="16" rx="5" fill="#EBF1F8" />
        <Rect x="119" y="173" width="26" height="5" rx="2.5" fill="#0F294A" />
        <Rect x="119" y="182" width="18" height="4" rx="2" fill="#94A3B8" />
        <Rect x="150" y="175" width="12" height="8" rx="4" fill="#15803D" />

        {/* Floating verified tag badge */}
        <Rect x="166" y="72" width="52" height="36" rx="10" fill="#0D7C7B" />
        <Path
          d="M184 90 L190 96 L201 84"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    );
  }

  if (slideId === 'stay-informed') {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 260 240"
        accessible
        accessibilityRole="image"
        accessibilityLabel="Illustration of an official price announcement notification on a mobile phone"
      >
        <Defs>
          <LinearGradient id="bgSoft2" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FDF4E3" />
            <Stop offset="100%" stopColor="#EBF1F8" />
          </LinearGradient>
        </Defs>

        <Circle cx="130" cy="122" r="96" fill="url(#bgSoft2)" />

        {/* Smartphone base */}
        <Rect x="78" y="34" width="104" height="182" rx="22" fill="#0F294A" />
        <Rect x="86" y="44" width="88" height="162" rx="15" fill="#F7F9FC" />

        {/* Background feed placeholders */}
        <Rect x="96" y="128" width="68" height="24" rx="6" fill="#E6ECF3" />
        <Rect x="96" y="160" width="68" height="24" rx="6" fill="#E6ECF3" />

        {/* Prominent official announcement banner card */}
        <Rect x="44" y="58" width="172" height="62" rx="14" fill="#FFFFFF" stroke="#0F294A" strokeWidth="1.8" />
        <Rect x="56" y="70" width="34" height="34" rx="10" fill="#0F294A" />
        {/* Civic shield icon inside notification */}
        <Path
          d="M73 77 L82 81 V88 C82 93.5 78 97.5 73 99 C68 97.5 64 93.5 64 88 V81 L73 77 Z"
          fill="#E5A93B"
        />
        <Path
          d="M69.5 88 L72 90.5 L77 85"
          stroke="#0F294A"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Abstract notice lines & verified pill */}
        <Rect x="98" y="72" width="44" height="10" rx="5" fill="#E6F5F5" />
        <Rect x="104" y="75.5" width="32" height="3" rx="1.5" fill="#0D7C7B" />
        <Rect x="98" y="88" width="102" height="6" rx="3" fill="#0F294A" />
        <Rect x="98" y="99" width="76" height="5" rx="2.5" fill="#64748B" />

        {/* Bell badge */}
        <Circle cx="206" cy="60" r="15" fill="#C98A1A" />
        <Path
          d="M206 52 C202.5 52 200 54.5 200 58 V63 L198 65 H214 L212 63 V58 C212 54.5 209.5 52 206 52 Z"
          fill="#FFFFFF"
        />
        <Circle cx="206" cy="67.5" r="2" fill="#FFFFFF" />
      </Svg>
    );
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 260 240"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Illustration of historical price trends and market comparisons"
    >
      <Defs>
        <LinearGradient id="bgSoft3" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#E6F5F5" />
          <Stop offset="100%" stopColor="#EBF1F8" />
        </LinearGradient>
      </Defs>

      <Circle cx="130" cy="122" r="96" fill="url(#bgSoft3)" />

      {/* Main analytics card */}
      <Rect x="42" y="44" width="176" height="120" rx="16" fill="#FFFFFF" stroke="#DCE3EC" strokeWidth="1.5" />

      {/* Subtle gridlines */}
      <Path d="M60 76 H200 M60 102 H200 M60 128 H200 M60 150 H200" stroke="#EFF3F8" strokeWidth="1.5" />

      {/* Comparison bars */}
      <Rect x="68" y="114" width="16" height="36" rx="4" fill="#DCE3EC" />
      <Rect x="96" y="98" width="16" height="52" rx="4" fill="#0D7C7B" opacity="0.65" />
      <Rect x="124" y="106" width="16" height="44" rx="4" fill="#0F294A" opacity="0.75" />
      <Rect x="152" y="84" width="16" height="66" rx="4" fill="#0D7C7B" />
      <Rect x="180" y="70" width="16" height="80" rx="4" fill="#C98A1A" />

      {/* Trend line overlay */}
      <Path
        d="M76 104 L104 88 L132 94 L160 74 L188 60"
        stroke="#0F294A"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle cx="104" cy="88" r="4" fill="#FFFFFF" stroke="#0F294A" strokeWidth="2.2" />
      <Circle cx="160" cy="74" r="4" fill="#FFFFFF" stroke="#0F294A" strokeWidth="2.2" />
      <Circle cx="188" cy="60" r="5" fill="#E5A93B" stroke="#0F294A" strokeWidth="2.2" />

      {/* Market comparison pill card below */}
      <Rect x="58" y="176" width="144" height="34" rx="10" fill="#0F294A" />
      <Circle cx="76" cy="193" r="5" fill="#1EB53A" />
      <Rect x="88" y="190" width="38" height="6" rx="3" fill="#FFFFFF" />
      <Circle cx="142" cy="193" r="5" fill="#E5A93B" />
      <Rect x="154" y="190" width="34" height="6" rx="3" fill="#CBD5E1" />
    </Svg>
  );
};
