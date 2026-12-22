import { useCallback, useEffect, useState } from 'react';
import { pushService } from '../Services/pushService';
import type { PushStatus } from '../Services/pushService';

export interface PushState {
  /** null while the status is being read */
  status: PushStatus | null;
  busy: boolean;
  /** Asks permission and subscribes this device; returns the resulting status (throws on failure) */
  enable: () => Promise<PushStatus>;
  /** Removes this device's subscription */
  disable: () => Promise<void>;
  refresh: () => Promise<void>;
}

/** Push state of this device for the invite (Alerts tab) and the Profile toggle */
export const usePushStatus = (): PushState => {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setStatus(await pushService.getStatus());
    } catch {
      setStatus('unsupported');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enable = useCallback(async (): Promise<PushStatus> => {
    setBusy(true);
    try {
      const next = await pushService.subscribe();
      setStatus(next);
      return next;
    } finally {
      setBusy(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      await pushService.unsubscribe();
      setStatus(await pushService.getStatus());
    } finally {
      setBusy(false);
    }
  }, []);

  return { status, busy, enable, disable, refresh };
};

export default usePushStatus;
