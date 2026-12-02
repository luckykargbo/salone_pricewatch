import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  defaultNotificationRepository,
  NotificationRepository,
} from '@/services/notifications/notificationService';
import {
  NotificationFilterTab,
  NotificationItem,
  NotificationsFetchMeta,
} from '@/types/notifications';

export interface UseNotificationCentreResult {
  status: 'loading' | 'ready' | 'error';
  errorMessage: string | null;
  items: NotificationItem[];
  filteredItems: NotificationItem[];
  unreadCount: number;
  activeTab: NotificationFilterTab;
  meta: NotificationsFetchMeta | null;
  isRefreshing: boolean;
  setActiveTab: (tab: NotificationFilterTab) => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismiss: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
  retry: () => void;
}

export function useNotificationCentre(
  userId: string | null,
  repository: NotificationRepository = defaultNotificationRepository,
): UseNotificationCentreResult {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [meta, setMeta] = useState<NotificationsFetchMeta | null>(null);
  const [activeTab, setActiveTab] = useState<NotificationFilterTab>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    repository.fetchNotifications(userId).then((result) => {
      if (!active) return;
      if (result.ok) {
        setItems(result.data.items);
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
  }, [userId, repository, reloadToken]);

  const unreadCount = useMemo(
    () => items.filter((item) => !item.isRead).length,
    [items],
  );

  const filteredItems = useMemo(() => {
    if (activeTab === 'unread') return items.filter((item) => !item.isRead);
    if (activeTab === 'read') return items.filter((item) => item.isRead);
    return items;
  }, [items, activeTab]);

  const markAsRead = useCallback(
    async (id: string) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
      );
      await repository.markAsRead(id);
    },
    [repository],
  );

  const markAllAsRead = useCallback(async () => {
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    await repository.markAllAsRead();
  }, [repository]);

  const dismiss = useCallback(
    async (id: string) => {
      setItems((prev) => prev.filter((item) => item.id !== id));
      await repository.dismissNotification(id);
    },
    [repository],
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setErrorMessage(null);
    const result = await repository.fetchNotifications(userId);
    if (result.ok) {
      setItems(result.data.items);
      setMeta(result.data.meta);
      setStatus('ready');
    } else {
      setErrorMessage(result.message);
      setStatus('error');
    }
    setIsRefreshing(false);
  }, [userId, repository]);

  const retry = useCallback(() => {
    setStatus('loading');
    setErrorMessage(null);
    setReloadToken((n) => n + 1);
  }, []);

  return {
    status,
    errorMessage,
    items,
    filteredItems,
    unreadCount,
    activeTab,
    meta,
    isRefreshing,
    setActiveTab,
    markAsRead,
    markAllAsRead,
    dismiss,
    refresh,
    retry,
  };
}
