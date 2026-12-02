import { useCallback, useEffect, useRef, useState } from 'react';

import {
  DashboardRepository,
  defaultDashboardRepository,
} from '@/services/dashboard/dashboardService';
import { DashboardLoadStatus, HomeDashboardData } from '@/types/dashboard';

export interface UseHomeDashboardResult {
  status: DashboardLoadStatus;
  data: HomeDashboardData | null;
  errorMessage: string | null;
  isRefreshing: boolean;
  refresh: () => Promise<void>;
  retry: () => Promise<void>;
}

export function useHomeDashboard(
  districtCode: string | null,
  isReadyToFetch: boolean,
  repository: DashboardRepository = defaultDashboardRepository,
): UseHomeDashboardResult {
  const [status, setStatus] = useState<DashboardLoadStatus>('loading');
  const [data, setData] = useState<HomeDashboardData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const activeRequestId = useRef(0);
  const lastFetchedDistrict = useRef<string | null | undefined>(undefined);

  const load = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const requestId = ++activeRequestId.current;
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setStatus('loading');
      }
      setErrorMessage(null);

      const result = await repository.fetchHomeDashboard(districtCode);
      if (requestId !== activeRequestId.current) return;

      if (result.ok) {
        lastFetchedDistrict.current = districtCode;
        setData(result.data);
        setStatus('ready');
      } else {
        setErrorMessage(result.message);
        setStatus(result.code === 'offline' ? 'offline' : 'error');
      }

      if (mode === 'refresh') {
        setIsRefreshing(false);
      }
    },
    [districtCode, repository],
  );

  useEffect(() => {
    if (!isReadyToFetch) return;
    if (lastFetchedDistrict.current === districtCode && data !== null) return;
    void load('initial');
  }, [districtCode, isReadyToFetch, data, load]);

  const refresh = useCallback(async () => {
    await load('refresh');
  }, [load]);

  const retry = useCallback(async () => {
    await load('initial');
  }, [load]);

  return {
    status,
    data,
    errorMessage,
    isRefreshing,
    refresh,
    retry,
  };
}
