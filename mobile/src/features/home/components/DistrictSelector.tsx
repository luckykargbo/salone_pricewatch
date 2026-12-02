import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppCard, Divider, IconButton, SearchInput } from '@/components';
import {
  District,
  DISTRICTS,
  GEOGRAPHY_STATUS,
  PROVINCES,
  searchDistricts,
} from '@/data/districts';
import { useTheme } from '@/theme';

export interface DistrictSelectorProps {
  selectedDistrictCode: string | null;
  selectedDistrictName: string | null;
  onSelectDistrict: (districtCode: string | null) => void;
}

export const DistrictSelector: React.FC<DistrictSelectorProps> = ({
  selectedDistrictCode,
  selectedDistrictName,
  onSelectDistrict,
}) => {
  const theme = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [query, setQuery] = useState('');

  const filteredDistricts = useMemo(
    () => (query.trim().length > 0 ? searchDistricts(query) : [...DISTRICTS]),
    [query],
  );

  const groupedByProvince = useMemo(() => {
    return PROVINCES.map((province) => ({
      province,
      districts: filteredDistricts.filter((d) => d.provinceCode === province.code),
    })).filter((group) => group.districts.length > 0);
  }, [filteredDistricts]);

  const handleChoose = (districtCode: string | null) => {
    onSelectDistrict(districtCode);
    setModalVisible(false);
    setQuery('');
  };

  return (
    <>
      <AppCard
        variant="elevated"
        onPress={() => setModalVisible(true)}
        accessibilityLabel={`Change district. Currently selected: ${selectedDistrictName ?? 'All districts in Sierra Leone'}`}
        style={styles.selectorCard}
      >
        <View style={styles.selectorRow} testID="district-selector-trigger">
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: theme.colors.secondarySoft,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Ionicons name="location-outline" size={20} color={theme.colors.secondary} />
          </View>
          <View style={styles.selectorText}>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              Selected District
            </Text>
            <Text
              style={[theme.typography.subtitle, { color: theme.colors.primary, marginTop: 1 }]}
              numberOfLines={1}
            >
              {selectedDistrictName ?? 'All Districts (National)'}
            </Text>
          </View>
          <View
            style={[
              styles.changeChip,
              {
                backgroundColor: theme.colors.primarySoft,
                borderRadius: theme.radius.full,
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.xxs + 2,
              },
            ]}
          >
            <Text style={[theme.typography.caption, { color: theme.colors.primary }]}>Change</Text>
            <Ionicons
              name="chevron-down"
              size={14}
              color={theme.colors.primary}
              style={{ marginLeft: 4 }}
            />
          </View>
        </View>
      </AppCard>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView
          style={[styles.modalSafeArea, { backgroundColor: theme.colors.background }]}
          edges={['top', 'bottom', 'left', 'right']}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: theme.colors.surface,
                borderBottomColor: theme.colors.divider,
                paddingHorizontal: theme.layout.screenPaddingHorizontal,
                paddingVertical: theme.spacing.sm,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[theme.typography.h3, { color: theme.colors.primary }]}
                accessibilityRole="header"
              >
                Select District
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Choose a Sierra Leone district or view national coverage
              </Text>
            </View>
            <IconButton
              icon={<Ionicons name="close" size={22} color={theme.colors.primary} />}
              onPress={() => setModalVisible(false)}
              accessibilityLabel="Close district selector"
            />
          </View>

          <View
            style={{
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingTop: theme.spacing.md,
              paddingBottom: theme.spacing.xs,
            }}
          >
            <SearchInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search district or province..."
              accessibilityLabel="Search districts"
              testID="district-search-input"
            />
          </View>

          <ScrollView
            contentContainerStyle={{
              paddingHorizontal: theme.layout.screenPaddingHorizontal,
              paddingBottom: theme.spacing.xl,
            }}
            keyboardShouldPersistTaps="handled"
          >
            {/* National / All Districts Option */}
            <Pressable
              onPress={() => handleChoose(null)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selectedDistrictCode === null }}
              testID="district-option-all"
              style={({ pressed }) => [
                styles.optionRow,
                {
                  minHeight: theme.layout.minTouchTarget + 6,
                  backgroundColor:
                    selectedDistrictCode === null
                      ? theme.colors.primarySoft
                      : pressed
                        ? theme.colors.surfaceMuted
                        : theme.colors.surface,
                  borderColor:
                    selectedDistrictCode === null ? theme.colors.primary : theme.colors.border,
                  borderRadius: theme.radius.md,
                  marginTop: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.md,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.primary }]}>
                  All Districts (National Overview)
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  View national summary across Sierra Leone
                </Text>
              </View>
              {selectedDistrictCode === null ? (
                <Ionicons name="checkmark-circle" size={22} color={theme.colors.primary} />
              ) : null}
            </Pressable>

            {groupedByProvince.map(({ province, districts }) => (
              <View key={province.code} style={{ marginTop: theme.spacing.md }}>
                <Text
                  style={[
                    theme.typography.caption,
                    {
                      color: theme.colors.textMuted,
                      marginBottom: theme.spacing.xs,
                      letterSpacing: 0.6,
                    },
                  ]}
                >
                  {province.name.toUpperCase()}
                </Text>
                <AppCard variant="outlined" style={{ padding: 0, overflow: 'hidden' }}>
                  {districts.map((district: District, idx: number) => {
                    const isSelected = selectedDistrictCode === district.code;
                    return (
                      <View key={district.code}>
                        <Pressable
                          onPress={() => handleChoose(district.code)}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: isSelected }}
                          testID={`district-option-${district.code}`}
                          style={({ pressed }) => [
                            styles.districtItem,
                            {
                              minHeight: theme.layout.minTouchTarget + 4,
                              paddingHorizontal: theme.spacing.md,
                              backgroundColor: isSelected
                                ? theme.colors.primarySoft
                                : pressed
                                  ? theme.colors.surfaceMuted
                                  : theme.colors.surface,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              theme.typography.body,
                              {
                                color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                                fontWeight: isSelected
                                  ? theme.fontWeights.semibold
                                  : theme.fontWeights.regular,
                              },
                            ]}
                          >
                            {district.name}
                          </Text>
                          {isSelected ? (
                            <Ionicons
                              name="checkmark-circle"
                              size={20}
                              color={theme.colors.primary}
                            />
                          ) : null}
                        </Pressable>
                        {idx < districts.length - 1 ? <Divider spacingVertical={0} /> : null}
                      </View>
                    );
                  })}
                </AppCard>
              </View>
            ))}

            {groupedByProvince.length === 0 ? (
              <Text
                style={[
                  theme.typography.bodySmall,
                  {
                    color: theme.colors.textSecondary,
                    textAlign: 'center',
                    marginTop: theme.spacing.xl,
                  },
                ]}
              >
                No districts match &ldquo;{query.trim()}&rdquo;.
              </Text>
            ) : null}

            {!GEOGRAPHY_STATUS.districtsVerifiedAgainstPrimarySource ? (
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.textMuted,
                    marginTop: theme.spacing.lg,
                    textAlign: 'center',
                  },
                ]}
              >
                Sierra Leone&apos;s 16 districts are listed from a public reference registry;
                official market locality registries will connect in upcoming phases.
              </Text>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  selectorCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  selectorText: {
    flex: 1,
    marginRight: 8,
  },
  changeChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalSafeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingVertical: 10,
  },
  districtItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
});
