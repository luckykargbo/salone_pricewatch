import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SectionHeader } from '@/components';
import { useTheme } from '@/theme';

import { HOME_CATEGORY_SHORTCUTS, HomeCategoryShortcut } from '../utils';

export interface CategoryShortcutsProps {
  onSelectCategory: (category: HomeCategoryShortcut) => void;
}

export const CategoryShortcuts: React.FC<CategoryShortcutsProps> = ({ onSelectCategory }) => {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title="Essential Commodities"
        subtitle="Jump to prices by commodity category"
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: theme.spacing.sm, paddingVertical: 2 }}
      >
        {HOME_CATEGORY_SHORTCUTS.map((category) => (
          <Pressable
            key={category.id}
            onPress={() => onSelectCategory(category)}
            accessibilityRole="button"
            accessibilityLabel={`Browse ${category.name} prices`}
            testID={`category-shortcut-${category.id}`}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: pressed ? theme.colors.primarySoft : theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.lg,
                padding: theme.spacing.md,
              },
              theme.shadows.sm,
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: theme.colors.secondarySoft,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Ionicons name={category.icon} size={22} color={theme.colors.secondary} />
            </View>
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.primary, marginTop: theme.spacing.sm },
              ]}
              numberOfLines={2}
            >
              {category.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  tile: {
    width: 142,
    minHeight: 112,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
