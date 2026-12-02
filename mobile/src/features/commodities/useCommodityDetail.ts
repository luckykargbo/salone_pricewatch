import { useCallback, useEffect, useState } from 'react';

import {
  CommodityRepository,
  defaultCommodityRepository,
} from '@/services/commodities/commodityService';
import { CommodityDetailRecord } from '@/types/commodities';

export interface UseCommodityDetailResult {
  status: 'loading' | 'ready' | 'not_found' | 'error';
  record: CommodityDetailRecord | null;
  errorMessage: string | null;
  retry: () => Promise<void>;
}

export function useCommodityDetail(
  commodityId: string,
  repository: CommodityRepository = defaultCommodityRepository,
): UseCommodityDetailResult {
  const [status, setStatus] = useState<'loading' | 'ready' | 'not_found' | 'error'>(
    commodityId ? 'loading' : 'not_found',
  );
  const [record, setRecord] = useState<CommodityDetailRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    commodityId ? null : 'No commodity identifier was provided.',
  );
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!commodityId) return;
    let active = true;
    repository.fetchCommodityDetail(commodityId).then((result) => {
      if (!active) return;
      if (result.ok) {
        setRecord(result.data);
        setErrorMessage(null);
        setStatus('ready');
      } else if (result.code === 'not_found') {
        setRecord(null);
        setErrorMessage(result.message);
        setStatus('not_found');
      } else {
        setRecord(null);
        setErrorMessage(result.message);
        setStatus('error');
      }
    });
    return () => {
      active = false;
    };
  }, [commodityId, repository, reloadToken]);

  const retry = useCallback(async () => {
    setStatus('loading');
    setErrorMessage(null);
    setReloadToken((n) => n + 1);
  }, []);

  return {
    status,
    record,
    errorMessage,
    retry,
  };
}
