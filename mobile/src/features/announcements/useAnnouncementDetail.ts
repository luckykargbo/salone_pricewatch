import { useCallback, useEffect, useState } from 'react';

import {
  AnnouncementRepository,
  defaultAnnouncementRepository,
} from '@/services/announcements/announcementService';
import { GovernmentAnnouncement } from '@/types/announcements';

export interface UseAnnouncementDetailResult {
  status: 'loading' | 'ready' | 'not_found' | 'error';
  announcement: GovernmentAnnouncement | null;
  errorMessage: string | null;
  retry: () => void;
}

export function useAnnouncementDetail(
  announcementId: string,
  repository: AnnouncementRepository = defaultAnnouncementRepository,
): UseAnnouncementDetailResult {
  const [status, setStatus] = useState<'loading' | 'ready' | 'not_found' | 'error'>(
    announcementId ? 'loading' : 'not_found',
  );
  const [announcement, setAnnouncement] = useState<GovernmentAnnouncement | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    announcementId ? null : 'No announcement identifier was provided.',
  );
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!announcementId) return;
    let active = true;
    repository.fetchAnnouncementById(announcementId).then((result) => {
      if (!active) return;
      if (result.ok) {
        setAnnouncement(result.data);
        setErrorMessage(null);
        setStatus('ready');
      } else if (result.code === 'not_found') {
        setAnnouncement(null);
        setErrorMessage(result.message);
        setStatus('not_found');
      } else {
        setAnnouncement(null);
        setErrorMessage(result.message);
        setStatus('error');
      }
    });
    return () => {
      active = false;
    };
  }, [announcementId, repository, reloadToken]);

  const retry = useCallback(() => {
    setStatus('loading');
    setErrorMessage(null);
    setReloadToken((n) => n + 1);
  }, []);

  return { status, announcement, errorMessage, retry };
}
