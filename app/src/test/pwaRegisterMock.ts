import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { vi } from 'vitest';
import type { RegisterSWOptions } from 'virtual:pwa-register/react';

/** Replaces `virtual:pwa-register/react` in tests (alias in vitest.config.ts) — skill react-pwa §11 */
export interface PwaRegisterState {
  needRefresh: boolean;
  offlineReady: boolean;
}

const INITIAL_STATE: PwaRegisterState = { needRefresh: false, offlineReady: false };
let state: PwaRegisterState = { ...INITIAL_STATE };
let options: RegisterSWOptions | undefined;
const setters = new Set<(next: PwaRegisterState) => void>();

export const updateServiceWorkerMock = vi.fn(async (_reloadPage?: boolean): Promise<void> => undefined);

/** Sets the state returned by the hook (also updates mounted components) */
export const setPwaRegisterState = (next: Partial<PwaRegisterState>): void => {
  state = { ...state, ...next };
  setters.forEach((set) => set(state));
};

export const lastRegisterOptions = (): RegisterSWOptions | undefined => options;

/** Called in afterEach of setup.ts */
export const resetPwaRegisterMock = (): void => {
  state = { ...INITIAL_STATE };
  options = undefined;
  setters.clear();
  updateServiceWorkerMock.mockReset();
  updateServiceWorkerMock.mockImplementation(async () => undefined);
};

export const useRegisterSW = (
  registerOptions?: RegisterSWOptions,
): {
  needRefresh: [boolean, Dispatch<SetStateAction<boolean>>];
  offlineReady: [boolean, Dispatch<SetStateAction<boolean>>];
  updateServiceWorker: (reloadPage?: boolean) => Promise<void>;
} => {
  options = registerOptions;
  const [needRefresh, setNeedRefresh] = useState(state.needRefresh);
  const [offlineReady, setOfflineReady] = useState(state.offlineReady);
  useEffect(() => {
    const sync = (next: PwaRegisterState) => {
      setNeedRefresh(next.needRefresh);
      setOfflineReady(next.offlineReady);
    };
    setters.add(sync);
    return () => {
      setters.delete(sync);
    };
  }, []);
  return {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker: updateServiceWorkerMock,
  };
};
