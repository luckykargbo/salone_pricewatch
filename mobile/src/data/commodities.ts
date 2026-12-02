import { Ionicons } from '@expo/vector-icons';

/**
 * Development SAMPLE catalogue, used only until the backend catalogue is connected.
 * It lists names for preference selection and must never contain prices.
 */
export const COMMODITY_CATALOGUE_IS_SAMPLE = true;

export interface Commodity {
  id: string;
  name: string;
}

export interface CommodityCategory {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  commodities: readonly Commodity[];
}

export const COMMODITY_CATEGORIES: readonly CommodityCategory[] = [
  {
    id: 'food-agriculture',
    name: 'Food and agriculture',
    icon: 'nutrition-outline',
    commodities: [
      { id: 'rice', name: 'Rice' },
      { id: 'cooking-oil', name: 'Cooking oil' },
      { id: 'onions', name: 'Onions' },
      { id: 'sugar', name: 'Sugar' },
    ],
  },
  {
    id: 'fuel-energy',
    name: 'Fuel and energy',
    icon: 'flame-outline',
    commodities: [
      { id: 'petrol', name: 'Petrol' },
      { id: 'diesel', name: 'Diesel' },
    ],
  },
  {
    id: 'construction-materials',
    name: 'Construction materials',
    icon: 'construct-outline',
    commodities: [{ id: 'cement', name: 'Cement' }],
  },
  {
    id: 'household-essentials',
    name: 'Household essentials',
    icon: 'basket-outline',
    commodities: [{ id: 'soap', name: 'Soap' }],
  },
];

/** Adds or removes an id without mutating the input. */
export function toggleCommodity(selected: readonly string[], id: string): string[] {
  return selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
}
