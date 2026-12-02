import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  AnnouncementRepository,
  defaultAnnouncementRepository,
} from '@/services/announcements/announcementService';
import {
  countActiveAnnouncementFilters,
  DEFAULT_ANNOUNCEMENT_FILTERS,
  filterAnnouncements,
  selectFeaturedAnnouncement,
} from '@/services/announcements/announcementUtils';
import {
  AnnouncementCategory,
  AnnouncementFilterState,
  AnnouncementsFetchMeta,
  GovernmentAnnouncement,
  GovernmentAnnouncementStatus,
} from '@/types/announcements';

export interface UseAnnouncementsResult {
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  categories: AnnouncementCategory[];
  featuredAnnouncement: GovernmentAnnouncement | null;
  filteredAnnouncements: GovernmentAnnouncement[];
  meta: AnnouncementsFetchMeta | null;
  filters: AnnouncementFilterState;
  activeFilterCount: number;
  isRefreshing: boolean;
  setQuery: (query: string) => void;
  setStatusFilter: (status: GovernmentAnnouncementStatus | null) => void;
  setCategoryId: (categoryId: string | null) => void;
  setAuthorityName: (name: string) => void;
  setCommodityQuery: (commodity: string) => void;
  setPublishedAfter: (date: string) => void;
  setEffectiveAfter: (date: string) => void;
  clearAllFilters: () => void;
  refresh: () => Promise<void>;
  retry: () => void;
}

export function useAnnouncements(
  repository: AnnouncementRepository = defaultAnnouncementRepository,
): UseAnnouncementsResult {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [categories, setCategories] = useState<AnnouncementCategory[]>([]);
  const [allAnnouncements, setAllAnnouncements] = useState<GovernmentAnnouncement[]>([]);
  const [meta, setMeta] = useState<AnnouncementsFetchMeta | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [filters, setFilters] = useState<AnnouncementFilterState>(DEFAULT_ANNOUNCEMENT_FILTERS);

  useEffect(() => {
    let active = true;
    repository.fetchAnnouncements().then((result) => {
      if (!active) return;
      if (result.ok) {
        setCategories(result.data.categories);
        setAllAnnouncements(result.data.announcements);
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

  const featuredAnnouncement = useMemo(
    () => selectFeaturedAnnouncement(allAnnouncements),
    [allAnnouncements],
  );

  const filteredAnnouncements = useMemo(
    () => filterAnnouncements(allAnnouncements, categories, filters),
    [allAnnouncements, categories, filters],
  );

  const activeFilterCount = useMemo(() => countActiveAnnouncementFilters(filters), [filters]);

  const setQuery = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, query }));
  }, []);

  const setStatusFilter = useCallback((next: GovernmentAnnouncementStatus | null) => {
    setFilters((prev) => ({ ...prev, status: next }));
  }, []);

  const setCategoryId = useCallback((categoryId: string | null) => {
    setFilters((prev) => ({ ...prev, categoryId }));
  }, []);

  const setAuthorityName = useCallback((authorityName: string) => {
    setFilters((prev) => ({ ...prev, authorityName }));
  }, []);

  const setCommodityQuery = useCallback((commodityQuery: string) => {
    setFilters((prev) => ({ ...prev, commodityQuery }));
  }, []);

  const setPublishedAfter = useCallback((publishedAfter: string) => {
    setFilters((prev) => ({ ...prev, publishedAfter }));
  }, []);

  const setEffectiveAfter = useCallback((effectiveAfter: string) => {
    setFilters((prev) => ({ ...prev, effectiveAfter }));
  }, []);

  const clearAllFilters = useCallback(() => {
    setFilters({ ...DEFAULT_ANNOUNCEMENT_FILTERS });
  }, []);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setErrorMessage(null);
    const result = await repository.fetchAnnouncements();
    if (result.ok) {
      setCategories(result.data.categories);
      setAllAnnouncements(result.data.announcements);
      setMeta(result.data.meta);
      setStatus('ready');
    } else {
      setErrorMessage(result.message);
      setStatus('error');
    }
    setIsRefreshing(false);
  }, [repository]);

  const retry = useCallback(() => {
    setStatus('loading');
    setErrorMessage(null);
    setReloadToken((n) => n + 1);
  }, []);

  return {
    status,
    errorMessage,
    categories,
    featuredAnnouncement,
    filteredAnnouncements,
    meta,
    filters,
    activeFilterCount,
    isRefreshing,
    setQuery,
    setStatusFilter,
    setCategoryId,
    setAuthorityName,
    setCommodityQuery,
    setPublishedAfter,
    setEffectiveAfter,
    clearAllFilters,
    refresh,
    retry,
  };
}
