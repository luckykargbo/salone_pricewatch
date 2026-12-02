import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  countActiveFilters,
  DEFAULT_CATALOGUE_FILTERS,
  filterAndSortCommodities,
} from '@/services/commodities/commodityFilter';
import {
  CommodityRepository,
  defaultCommodityRepository,
} from '@/services/commodities/commodityService';
import {
  CatalogueCategory,
  CatalogueFetchMeta,
  CatalogueFilterState,
  CatalogueSortOption,
  CommodityCatalogueItem,
} from '@/types/commodities';

export interface UseCommodityCatalogueResult {
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  categories: CatalogueCategory[];
  allItems: CommodityCatalogueItem[];
  filteredItems: CommodityCatalogueItem[];
  categoryCounts: Record<string, number>;
  meta: CatalogueFetchMeta | null;
  filters: CatalogueFilterState;
  activeFilterCount: number;
  priceSortSkippedDueToUnits: boolean;
  isRefreshing: boolean;
  setQuery: (query: string) => void;
  setCategoryId: (categoryId: string | null) => void;
  setOnlyVerified: (onlyVerified: boolean) => void;
  setOnlyWithPriceData: (onlyWithPriceData: boolean) => void;
  setDistrictCode: (districtCode: string | null) => void;
  setSortBy: (sortBy: CatalogueSortOption) => void;
  clearAllFilters: () => void;
  refresh: () => Promise<void>;
  retry: () => Promise<void>;
}

export function useCommodityCatalogue(
  initialCategoryId: string | null = null,
  repository: CommodityRepository = defaultCommodityRepository,
): UseCommodityCatalogueResult {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [categories, setCategories] = useState<CatalogueCategory[]>([]);
  const [allItems, setAllItems] = useState<CommodityCatalogueItem[]>([]);
  const [meta, setMeta] = useState<CatalogueFetchMeta | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const [filters, setFilters] = useState<CatalogueFilterState>({
    ...DEFAULT_CATALOGUE_FILTERS,
    categoryId: initialCategoryId,
  });
  const [trackedInitialCategory, setTrackedInitialCategory] = useState<string | null>(
    initialCategoryId,
  );

  if (trackedInitialCategory !== initialCategoryId) {
    setTrackedInitialCategory(initialCategoryId);
    setFilters((prev) => ({ ...prev, categoryId: initialCategoryId }));
  }

  useEffect(() => {
    let active = true;
    repository.fetchCatalogue().then((result) => {
      if (!active) return;
      if (result.ok) {
        setCategories(result.data.categories);
        setAllItems(result.data.items);
        setMeta(result.data.meta);
        setErrorMessage(null);
        setStatus('ready');
      } else {
        setErrorMessage(result.message);
        setStatus('error');
      }
    });
    return () => {
      active = false;
    };
  }, [repository, reloadToken]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of allItems) {
      if (!item.commodity.isActive) continue;
      counts[item.commodity.categoryId] = (counts[item.commodity.categoryId] ?? 0) + 1;
    }
    return counts;
  }, [allItems]);

  const { results: filteredItems, priceSortSkippedDueToUnits } = useMemo(
    () => filterAndSortCommodities(allItems, categories, filters),
    [allItems, categories, filters],
  );

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  const setQuery = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, query }));
  }, []);

  const setCategoryId = useCallback((categoryId: string | null) => {
    setFilters((prev) => ({ ...prev, categoryId }));
  }, []);

  const setOnlyVerified = useCallback((onlyVerified: boolean) => {
    setFilters((prev) => ({ ...prev, onlyVerified }));
  }, []);

  const setOnlyWithPriceData = useCallback((onlyWithPriceData: boolean) => {
    setFilters((prev) => ({ ...prev, onlyWithPriceData }));
  }, []);

  const setDistrictCode = useCallback((districtCode: string | null) => {
    setFilters((prev) => ({ ...prev, districtCode }));
  }, []);

  const setSortBy = useCallback((sortBy: CatalogueSortOption) => {
    setFilters((prev) => ({ ...prev, sortBy }));
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters({ ...DEFAULT_CATALOGUE_FILTERS });
  }, []);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setErrorMessage(null);
    const result = await repository.fetchCatalogue();
    if (result.ok) {
      setCategories(result.data.categories);
      setAllItems(result.data.items);
      setMeta(result.data.meta);
      setStatus('ready');
    } else {
      setErrorMessage(result.message);
      setStatus('error');
    }
    setIsRefreshing(false);
  }, [repository]);

  const retry = useCallback(async () => {
    setStatus('loading');
    setErrorMessage(null);
    setReloadToken((n) => n + 1);
  }, []);

  return {
    status,
    errorMessage,
    categories,
    allItems,
    filteredItems,
    categoryCounts,
    meta,
    filters,
    activeFilterCount,
    priceSortSkippedDueToUnits,
    isRefreshing,
    setQuery,
    setCategoryId,
    setOnlyVerified,
    setOnlyWithPriceData,
    setDistrictCode,
    setSortBy,
    clearAllFilters,
    refresh,
    retry,
  };
}
