import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Interval of the check for a new app version */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export interface AppUpdate {
  /** A new version is waiting (new SW installed in `waiting`) */
  needRefresh: boolean;
  /** The app is ready to open without internet (first precache done) */
  offlineReady: boolean;
  /** "Update" in progress (the app will reload) */
  updating: boolean;
  /** Activates the new SW and reloads on the same route; `false` if it failed before reloading */
  update: () => Promise<boolean>;
  /** "Not now": hides the notice; the new version comes on the next cold start */
  dismiss: () => void;
}

/** Service worker registration and controlled update. Used once, by AppUpdateProvider. */
export const useAppUpdate = (): AppUpdate => {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [updating, setUpdating] = useState(false);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_swUrl, swRegistration) => {
      if (swRegistration) setRegistration(swRegistration);
    },
  });

  useEffect(() => {
    if (!registration) return undefined;
    const check = () => {
      // Offline or with an install in progress there is nothing to fetch
      if (registration.installing || navigator.onLine === false) return;
      registration.update().catch(() => undefined);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') check();
    };
    const interval = setInterval(check, UPDATE_CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [registration]);

  const update = useCallback(async (): Promise<boolean> => {
    setUpdating(true);
    try {
      await updateServiceWorker(true);
      return true;
    } catch {
      setUpdating(false);
      return false;
    }
  }, [updateServiceWorker]);

  const dismiss = useCallback(() => {
    setNeedRefresh(false);
    setOfflineReady(false);
  }, [setNeedRefresh, setOfflineReady]);

  return useMemo(
    () => ({ needRefresh, offlineReady, updating, update, dismiss }),
    [needRefresh, offlineReady, updating, update, dismiss],
  );
};

export default useAppUpdate;
