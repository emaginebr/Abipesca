import { useCallback, useEffect, useState } from 'react';
import { useNewsArticles } from '../../hooks/useNewsArticles';
import type { AiStatusInfo } from '../../types/news';

const DISABLED: AiStatusInfo = { textEnabled: false, imageEnabled: false, textRemaining: 0, imageRemaining: 0 };

/** AI availability for the logged editor. Any failure = AI hidden (the backend stays the source of truth). */
export function useAiStatus() {
  const { getAiStatus } = useNewsArticles();
  const [status, setStatus] = useState<AiStatusInfo>(DISABLED);

  const refresh = useCallback(() => {
    getAiStatus().then(setStatus).catch(() => setStatus(DISABLED));
  }, [getAiStatus]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { status, refresh };
}
