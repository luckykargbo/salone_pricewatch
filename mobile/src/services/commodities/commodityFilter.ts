import {
  CatalogueCategory,
  CatalogueCommodity,
  CatalogueFilterState,
  CommodityCatalogueItem,
  CommodityMarketObservation,
} from '@/types/commodities';

export const DEFAULT_CATALOGUE_FILTERS: CatalogueFilterState = {
  query: '',
  categoryId: null,
  onlyVerified: false,
  onlyWithPriceData: false,
  districtCode: null,
  sortBy: 'alpha-asc',
};

const normalize = (value: string): string =>
  value.toLowerCase().replace(/[\s_-]+/g, ' ').trim();

/**
 * Two market observations are comparable ONLY when both unit of measure AND
 * product specification match (case- and whitespace-normalized).
 */
export function canCompareObservations(
  a: Pick<CommodityMarketObservation, 'unit' | 'specification'>,
  b: Pick<CommodityMarketObservation, 'unit' | 'specification'>,
): boolean {
  return (
    normalize(a.unit) === normalize(b.unit) &&
    normalize(a.specification) === normalize(b.specification)
  );
}

/**
 * Returns true if the subset of items with verified prices all share the exact same
 * measurement unit so price-based sorting is statistically valid.
 */
export function hasComparablePriceUnits(items: readonly CommodityCatalogueItem[]): boolean {
  const priced = items.filter((item) => item.latestVerifiedObservation !== null);
  if (priced.length < 2) return true;
  const firstUnit = normalize(priced[0].latestVerifiedObservation!.unit);
  return priced.every((item) => normalize(item.latestVerifiedObservation!.unit) === firstUnit);
}

export function matchesCommoditySearch(
  item: CommodityCatalogueItem,
  query: string,
  categoryMap: Map<string, CatalogueCategory>,
): boolean {
  const needle = normalize(query);
  if (!needle) return true;

  const { commodity } = item;
  const categoryName = categoryMap.get(commodity.categoryId)?.name ?? '';

  if (normalize(commodity.name).includes(needle)) return true;
  if (normalize(commodity.description).includes(needle)) return true;
  if (normalize(commodity.specification).includes(needle)) return true;
  if (normalize(categoryName).includes(needle)) return true;
  return commodity.alternativeNames.some((alt) => normalize(alt).includes(needle));
}

export function filterAndSortCommodities(
  items: readonly CommodityCatalogueItem[],
  categories: readonly CatalogueCategory[],
  filters: CatalogueFilterState,
): {
  results: CommodityCatalogueItem[];
  priceSortSkippedDueToUnits: boolean;
} {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const filtered = items.filter((item) => {
    if (!item.commodity.isActive) return false;
    if (filters.categoryId && item.commodity.categoryId !== filters.categoryId) return false;
    if (filters.onlyVerified && !item.latestVerifiedObservation) return false;
    if (filters.onlyWithPriceData && !item.hasPriceData) return false;
    if (filters.districtCode && !item.districtsCovered.includes(filters.districtCode)) return false;
    return matchesCommoditySearch(item, filters.query, categoryMap);
  });

  const sorted = [...filtered];
  let priceSortSkippedDueToUnits = false;

  if (filters.sortBy === 'alpha-asc') {
    sorted.sort((a, b) => a.commodity.name.localeCompare(b.commodity.name));
  } else if (filters.sortBy === 'alpha-desc') {
    sorted.sort((a, b) => b.commodity.name.localeCompare(a.commodity.name));
  } else if (filters.sortBy === 'recent') {
    sorted.sort((a, b) => {
      const aTime = a.latestObservation
        ? new Date(a.latestObservation.observedAt).getTime()
        : new Date(a.commodity.updatedAt).getTime();
      const bTime = b.latestObservation
        ? new Date(b.latestObservation.observedAt).getTime()
        : new Date(b.commodity.updatedAt).getTime();
      return bTime - aTime;
    });
  } else if (filters.sortBy === 'price-high' || filters.sortBy === 'price-low') {
    if (!hasComparablePriceUnits(sorted)) {
      // Never sort/compare incompatible units — fall back safely to alphabetical order.
      priceSortSkippedDueToUnits = true;
      sorted.sort((a, b) => a.commodity.name.localeCompare(b.commodity.name));
    } else {
      const direction = filters.sortBy === 'price-high' ? -1 : 1;
      sorted.sort((a, b) => {
        const aPrice = a.latestVerifiedObservation?.price;
        const bPrice = b.latestVerifiedObservation?.price;
        if (aPrice == null && bPrice == null) {
          return a.commodity.name.localeCompare(b.commodity.name);
        }
        if (aPrice == null) return 1;
        if (bPrice == null) return -1;
        return (aPrice - bPrice) * direction;
      });
    }
  }

  return { results: sorted, priceSortSkippedDueToUnits };
}

export function getRelatedCommodities(
  commodity: CatalogueCommodity,
  allItems: readonly CommodityCatalogueItem[],
  limit = 4,
): CommodityCatalogueItem[] {
  return allItems
    .filter(
      (item) =>
        item.commodity.id !== commodity.id &&
        item.commodity.isActive &&
        item.commodity.categoryId === commodity.categoryId,
    )
    .slice(0, limit);
}

export function countActiveFilters(filters: CatalogueFilterState): number {
  let count = 0;
  if (filters.categoryId) count += 1;
  if (filters.onlyVerified) count += 1;
  if (filters.onlyWithPriceData) count += 1;
  if (filters.districtCode) count += 1;
  if (filters.sortBy !== 'alpha-asc') count += 1;
  return count;
}
