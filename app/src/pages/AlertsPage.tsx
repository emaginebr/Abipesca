import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CheckCheck } from 'lucide-react';
import { AlertItem } from '../components/alerts/AlertItem';
import { PushPrompt } from '../components/alerts/PushPrompt';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { Eyebrow } from '../components/Eyebrow';
import { OfflineBanner } from '../components/OfflineBanner';
import { StateMessage } from '../components/StateMessage';
import { useAlerts } from '../hooks/useAlerts';
import { buildCategoryChips, filterByCategory } from '../utils/alertCategories';

const AlertsSkeleton = () => (
  <ul aria-hidden="true" className="m-0 flex list-none flex-col gap-2.5 px-[18px] pt-3">
    {[0, 1, 2, 3].map((i) => (
      <li key={i} className="flex animate-pulse gap-3 rounded-2xl bg-white p-3.5">
        <span className="size-10 shrink-0 rounded-xl bg-conecta-divider" />
        <span className="flex flex-1 flex-col gap-2 pt-1">
          <span className="h-2 w-14 rounded bg-conecta-divider" />
          <span className="h-3 w-11/12 rounded bg-conecta-divider" />
          <span className="h-2 w-20 rounded bg-conecta-divider" />
        </span>
      </li>
    ))}
  </ul>
);

/**
 * Alerts tab (prototype `ScreenAlerts`, specs/013-member-alerts US1/US2/US4): "Seus alertas." header,
 * push invite, list with colored icon, kind, "novo" marker and relative time, "Marcar tudo como lido";
 * loading, empty, error and offline (last list saved) states. Feature 014: category chips ("Todos" +
 * categories present in the loaded list, also over the offline cache) filter the list on the client;
 * "Marcar tudo como lido" still marks every alert.
 */
export const AlertsPage = () => {
  const { t } = useTranslation();
  const { alerts, unreadCount, loaded, loading, error, fromCache, savedAt, markingRead, loadAlerts, markAllRead } = useAlerts();
  // "Todos" (null) selected every time the tab opens
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const categoryChips = useMemo(() => buildCategoryChips(alerts), [alerts]);
  // The selected category vanished from the list (refresh/expired alerts): fall back to "Todos"
  const activeCategoryId =
    selectedCategoryId !== null && categoryChips.some((c) => c.categoryId === selectedCategoryId) ? selectedCategoryId : null;
  const visibleAlerts = useMemo(() => filterByCategory(alerts, activeCategoryId), [alerts, activeCategoryId]);

  useEffect(() => {
    if (selectedCategoryId !== null && activeCategoryId === null) setSelectedCategoryId(null);
  }, [selectedCategoryId, activeCategoryId]);

  const onMarkAllRead = async () => {
    const ok = await markAllRead();
    if (!ok) toast.error(t('alerts.markAllReadFailed'));
  };

  const showSkeleton = loading && !loaded;
  const failed = !loading && error !== null && !loaded;

  return (
    <>
      <section className="px-[18px] pb-3.5 pt-1">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <Eyebrow>{unreadCount > 0 ? t('alerts.newCount', { count: unreadCount }) : t('alerts.title')}</Eyebrow>
            <h1 className="mb-1 mt-1.5 text-[28px] font-bold leading-[1.1] tracking-conecta-display text-conecta-marinho">
              {t('alerts.headingLead')} <span className="text-conecta-verde-texto">{t('alerts.headingAccent')}</span>
            </h1>
            <p className="m-0 text-[13px] text-conecta-cinza-texto">{t('alerts.sub')}</p>
          </div>
        </div>
      </section>

      {loaded && categoryChips.length > 0 ? (
        <div role="group" aria-label={t('alerts.filterLabel')} className="conecta-rail flex gap-2 overflow-x-auto px-[18px] pb-3">
          <Chip active={activeCategoryId === null} pressed={activeCategoryId === null} onClick={() => setSelectedCategoryId(null)}>
            {t('alerts.filterAll')}
          </Chip>
          {categoryChips.map((c) => (
            <Chip
              key={c.categoryId}
              active={activeCategoryId === c.categoryId}
              pressed={activeCategoryId === c.categoryId}
              onClick={() => setSelectedCategoryId(c.categoryId)}
            >
              {c.title}
            </Chip>
          ))}
        </div>
      ) : null}

      <PushPrompt />

      {fromCache ? <OfflineBanner savedAt={savedAt} className="mt-3" /> : null}

      {unreadCount > 0 && !fromCache && alerts.length > 0 ? (
        <div className="flex justify-end px-[18px] pt-3">
          <button
            type="button"
            onClick={() => void onMarkAllRead()}
            disabled={markingRead}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 font-conecta-display text-[13px] font-semibold text-conecta-verde-texto underline-offset-2 hover:underline disabled:opacity-60"
          >
            <CheckCheck aria-hidden="true" className="size-4" />
            {t('alerts.markAllRead')}
          </button>
        </div>
      ) : null}

      <div aria-busy={loading} aria-live="polite">
        {showSkeleton ? (
          <>
            <span className="sr-only">{t('alerts.loading')}</span>
            <AlertsSkeleton />
          </>
        ) : null}

        {failed ? (
          <div className="mt-4">
            <StateMessage
              role="alert"
              title={error === 'offline' ? t('alerts.offlineEmptyTitle') : t('alerts.errorTitle')}
              body={error === 'offline' ? t('alerts.offlineEmptyBody') : t('alerts.errorBody')}
              illustration="illustrations/illust-net.webp"
              action={
                <Button onClick={() => void loadAlerts()} size="sm">
                  {t('alerts.retry')}
                </Button>
              }
            />
          </div>
        ) : null}

        {loaded && alerts.length === 0 ? (
          <div className="mt-4">
            <StateMessage title={t('alerts.emptyTitle')} body={t('alerts.emptyBody')} illustration="illustrations/illust-fish-single.webp" />
          </div>
        ) : null}

        {loaded && alerts.length > 0 && visibleAlerts.length === 0 ? (
          <div className="mt-4">
            <StateMessage title={t('alerts.emptyCategoryTitle')} illustration="illustrations/illust-fish-single.webp" />
          </div>
        ) : null}

        {loaded && visibleAlerts.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-2.5 px-[18px] pt-3">
            {visibleAlerts.map((alert) => (
              <li key={alert.alertId}>
                <AlertItem alert={alert} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </>
  );
};

export default AlertsPage;
