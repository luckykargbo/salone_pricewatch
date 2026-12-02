import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme';
import { CatalogueCategory } from '@/types/commodities';

export interface CategoryChipBarProps {
  categories: readonly CatalogueCategory[];
  selectedCategoryId: string | null;
  categoryCounts: Record<string, number>;
  totalCount: number;
  onSelectCategory: (categoryId: string | null) => void;
}

export const CategoryChipBar: React.FC<CategoryChipBarProps> = ({
  categories,
  selectedCategoryId,
  categoryCounts,
  totalCount,
  onSelectCategory,
}) => {
  const theme = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.scrollContent, { gap: theme.spacing.xs }]}
    >
      <Pressable
        onPress={() => onSelectCategory(null)}
        accessibilityRole="button"
        accessibilityState={{ selected: selectedCategoryId === null }}
        accessibilityLabel={`All categories (${totalCount})`}
        testID="category-chip-all"
        style={[
          styles.chip,
          {
            minHeight: theme.layout.minTouchTarget - 4,
            borderRadius: theme.radius.full,
            paddingHorizontal: theme.spacing.md,
            backgroundColor:
              selectedCategoryId === null ? theme.colors.primary : theme.colors.surface,
            borderColor:
              selectedCategoryId === null ? theme.colors.primary : theme.colors.border,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.caption,
            {
              color:
                selectedCategoryId === null
                  ? theme.colors.textOnPrimary
                  : theme.colors.textPrimary,
              fontWeight: theme.fontWeights.semibold,
            },
          ]}
        >
          All ({totalCount})
        </Text>
      </Pressable>

      {categories.map((category) => {
        const selected = selectedCategoryId === category.id;
        const count = categoryCounts[category.id] ?? 0;

        return (
          <Pressable
            key={category.id}
            onPress={() => onSelectCategory(selected ? null : category.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${category.name} (${count})`}
            testID={`category-chip-${category.id}`}
            style={[
              styles.chip,
              {
                minHeight: theme.layout.minTouchTarget - 4,
                borderRadius: theme.radius.full,
                paddingHorizontal: theme.spacing.md,
                backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
                borderColor: selected ? theme.colors.primary : theme.colors.border,
              },
            ]}
          >
            <Ionicons
              name={category.icon}
              size={14}
              color={selected ? theme.colors.textOnPrimary : theme.colors.secondary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                theme.typography.caption,
                {
                  color: selected ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                  fontWeight: theme.fontWeights.semibold,
                },
              ]}
              numberOfLines={1}
            >
              {category.name} ({count})
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingVertical: 8,
  },
});
