import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
  clearPublicCachedData,
  countPublicCachedEntries,
  performSafeSync,
  readOfflineSyncMeta,
  SyncStatus,
} from '@/services/offline/offlineSyncService';

export interface OfflineContextValue {
  isOffline: boolean;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  lastSyncMessage: string;
  cachedEntriesCount: number;
  syncNow: () => Promise<void>;
  clearPublicCaches: () => Promise<number>;
}

const OfflineContext = createContext<OfflineContextValue>({
  isOffline: false,
  syncStatus: 'idle',
  lastSyncedAt: null,
  lastSyncMessage: 'No synchronization run recorded on this device yet.',
  cachedEntriesCount: 0,
  syncNow: async () => undefined,
  clearPublicCaches: async () => 0,
});

export const OfflineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOffline, setIsOffline] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastSyncMessage, setLastSyncMessage] = useState<string>(
    'No synchronization run recorded on this device yet.',
  );
  const [cachedEntriesCount, setCachedEntriesCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    Promise.all([readOfflineSyncMeta(), countPublicCachedEntries()]).then(([meta, count]) => {
      if (!active) return;
      setLastSyncedAt(meta.lastSyncedAt);
      setSyncStatus(meta.lastOutcome);
      setLastSyncMessage(meta.lastMessage);
      setIsOffline(meta.lastOutcome === 'offline');
      setCachedEntriesCount(count);
    });
    return () => {
      active = false;
    };
  }, []);

  const syncNow = useCallback(async () => {
    setSyncStatus('syncing');
    const result = await performSafeSync();
    const count = await countPublicCachedEntries();
    setSyncStatus(result.status);
    setLastSyncedAt(result.syncedAt);
    setLastSyncMessage(result.message);
    setIsOffline(result.isOffline);
    setCachedEntriesCount(count);
  }, []);

  const clearPublicCaches = useCallback(async () => {
    const removed = await clearPublicCachedData();
    const count = await countPublicCachedEntries();
    setCachedEntriesCount(count);
    return removed;
  }, []);

  const value = useMemo<OfflineContextValue>(
    () => ({
      isOffline,
      syncStatus,
      lastSyncedAt,
      lastSyncMessage,
      cachedEntriesCount,
      syncNow,
      clearPublicCaches,
    }),
    [isOffline, syncStatus, lastSyncedAt, lastSyncMessage, cachedEntriesCount, syncNow, clearPublicCaches],
  );

  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
};

export const useOfflineSync = (): OfflineContextValue => useContext(OfflineContext);
