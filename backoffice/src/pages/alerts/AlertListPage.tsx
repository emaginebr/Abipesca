import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  AlertCircle,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Edit,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { useLanguage } from '../../Contexts/LanguageContext';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { alertColorLabelKey, alertIconLabelKey } from '../../lib/alertVisuals';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StateBlock } from '../../components/ui/StateBlock';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { PageHeader } from '../../components/PageHeader';
import { AlertBadge } from '../../components/alerts/AlertPreview';
import { useAlerts } from '../../hooks/useAlerts';
import { useNewsCategories } from '../../hooks/useNewsCategories';
import { selectClass } from '../../components/auth/FormControls';
import { AlertKind, AlertSource, AlertStatus, type AlertInfo } from '../../types/alerts';

const PAGE_SIZE = 20;

const statusBadge: Record<number, string> = {
  [AlertStatus.Pending]: 'badge-scheduled',
  [AlertStatus.Published]: 'badge-published',
};

/** Alerts for members (newest first, pending included) — create / edit / delete. */
export function AlertListPage() {
  const navigate = useNavigate();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { language } = useLanguage();
  const { page: alerts, loading, error, loadAlerts, deleteAlert } = useAlerts();
  const { flatTree, loadCategories } = useNewsCategories();

  const [currentPage, setCurrentPage] = useState(1);
  /** Category filter (feature 014); null = all categories */
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AlertInfo | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const dateLocale = language === 'pt' ? 'pt-BR' : 'en-US';

  const reload = () => loadAlerts({ page: currentPage, pageSize: PAGE_SIZE, categoryId: categoryFilter });

  useEffect(() => {
    loadAlerts({ page: currentPage, pageSize: PAGE_SIZE, categoryId: categoryFilter });
  }, [currentPage, categoryFilter, loadAlerts]);

  useEffect(() => {
    loadCategories().catch(() => toast.error(t('alerts.categoriesLoadFailed')));
  }, [loadCategories, t]);

  const changeCategoryFilter = (value: string) => {
    setCategoryFilter(value ? Number(value) : null);
    setCurrentPage(1);
  };

  const formatDate = (date?: string | null) => {
    if (!date) return '—';
    return new Date(date).toLocaleString(dateLocale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const kindLabels: Record<number, string> = {
    [AlertKind.Standalone]: t('alerts.kindStandalone'),
    [AlertKind.Article]: t('alerts.kindArticle'),
    [AlertKind.External]: t('alerts.kindExternal'),
  };

  const statusLabels: Record<number, string> = {
    [AlertStatus.Pending]: t('alerts.statusPending'),
    [AlertStatus.Published]: t('alerts.statusPublished'),
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteAlert(deleteTarget.alertId);
      toast.success(t('alerts.deleteSuccess'));
      setDeleteTarget(null);
      if (alerts && alerts.items.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else await reload();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t, 'alerts.failedToDelete'));
    } finally {
      setDeleteLoading(false);
    }
  };

  /** Destination column: linked article, external URL or "no click" for standalone alerts. */
  const renderTarget = (alert: AlertInfo) => {
    if (alert.kind === AlertKind.Article) {
      return (
        <span
          className="flex w-56 items-start gap-1.5 text-sm text-foreground"
          title={alert.articleTitle ?? undefined}
        >
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="line-clamp-2 min-w-0 break-words">{alert.articleTitle ?? t('alerts.articleRemoved')}</span>
        </span>
      );
    }
    if (alert.kind === AlertKind.External && alert.externalUrl) {
      return (
        <a
          href={alert.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={alert.externalUrl}
          className="flex w-56 items-start gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">{alert.externalUrl.replace(/^https:\/\//, '')}</span>
        </a>
      );
    }
    return <span className="text-sm text-muted-foreground">{t('alerts.noTarget')}</span>;
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={t('alerts.title')}
        description={t('alerts.pageDescription')}
        icon={<BellRing />}
        actions={
          <Button onClick={() => navigate(ROUTES.ALERTS_NEW)}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            {t('alerts.newAlert')}
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0 md:p-0">
          {/* Category filter */}
          <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:gap-3">
            <label htmlFor="alert-category-filter" className="text-sm font-semibold text-foreground">
              {t('alerts.filterCategory')}
            </label>
            <select
              id="alert-category-filter"
              value={categoryFilter ?? ''}
              onChange={(e) => changeCategoryFilter(e.target.value)}
              className={cn(selectClass, 'sm:max-w-xs')}
            >
              <option value="">{t('alerts.filterAllCategories')}</option>
              {flatTree.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {`${'\u00A0\u00A0'.repeat(c.depth)}${c.depth > 0 ? '└ ' : ''}${c.title}`}
                </option>
              ))}
            </select>
          </div>

          {loading && !alerts && (
            <StateBlock icon={<Loader2 className="animate-spin" />} title={t('alerts.loading')} />
          )}

          {error && !loading && (
            <StateBlock
              tone="error"
              icon={<AlertCircle />}
              title={t('alerts.errorLoading')}
              description={error}
              action={<Button onClick={() => reload()}>{t('common.tryAgain')}</Button>}
            />
          )}

          {!error && alerts && alerts.items.length === 0 && categoryFilter !== null && (
            <StateBlock
              icon={<BellRing />}
              title={t('alerts.noAlertsInCategory')}
              action={
                <Button variant="secondary" onClick={() => changeCategoryFilter('')}>
                  {t('alerts.clearCategoryFilter')}
                </Button>
              }
            />
          )}

          {!error && alerts && alerts.items.length === 0 && categoryFilter === null && (
            <StateBlock
              icon={<BellRing />}
              title={t('alerts.noAlerts')}
              description={t('alerts.noAlertsDescription')}
              action={
                <Button onClick={() => navigate(ROUTES.ALERTS_NEW)}>
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  {t('alerts.newAlert')}
                </Button>
              }
            />
          )}

          {!error && alerts && alerts.items.length > 0 && (
            <>
              <div className={cn('overflow-x-auto transition-opacity', loading && 'opacity-60')}>
                <table className="w-full min-w-[880px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-sm font-semibold text-muted-foreground">
                      <th scope="col" className="px-5 py-3">{t('alerts.tableAlert')}</th>
                      <th scope="col" className="px-5 py-3">{t('alerts.tableCategory')}</th>
                      <th scope="col" className="px-5 py-3">{t('alerts.tableKind')}</th>
                      <th scope="col" className="px-5 py-3">{t('alerts.tableTarget')}</th>
                      <th scope="col" className="px-5 py-3">{t('alerts.tableStatus')}</th>
                      <th scope="col" className="px-5 py-3">{t('alerts.tablePublishedAt')}</th>
                      <th scope="col" className="px-5 py-3 text-right">{t('alerts.tableActions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.items.map((alert) => (
                      <tr
                        key={alert.alertId}
                        onClick={() => navigate(ROUTES.ALERTS_EDIT(String(alert.alertId)))}
                        className="cursor-pointer border-b border-border last:border-b-0 transition-colors hover:bg-muted/40"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <span
                              title={`${t(alertIconLabelKey(alert.icon))} · ${t(alertColorLabelKey(alert.color))}`}
                            >
                              <AlertBadge icon={alert.icon} color={alert.color} />
                            </span>
                            <div className="min-w-0 max-w-md">
                              <p className="break-words font-medium text-foreground">{alert.message}</p>
                              {alert.source === AlertSource.Article && (
                                <p className="mt-0.5 text-sm text-muted-foreground">{t('alerts.fromArticle')}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[12rem] px-5 py-4 text-sm">
                          {alert.category ? (
                            <span className="inline-flex max-w-full items-center rounded-full border border-border bg-muted/40 px-2.5 py-0.5 font-medium text-foreground">
                              <span className="truncate">{alert.category.title}</span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground">{t('alerts.noCategory')}</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-foreground">
                          {kindLabels[alert.kind] ?? '—'}
                        </td>
                        <td className="px-5 py-4">{renderTarget(alert)}</td>
                        <td className="whitespace-nowrap px-5 py-4">
                          <span className={cn('badge-status', statusBadge[alert.status])}>
                            <span className="badge-dot" aria-hidden="true" />
                            {statusLabels[alert.status] ?? '—'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-muted-foreground">
                          {formatDate(alert.publishedAt)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(ROUTES.ALERTS_EDIT(String(alert.alertId)));
                              }}
                              aria-label={t('alerts.editTooltip')}
                              title={t('alerts.editTooltip')}
                            >
                              <Edit className="h-5 w-5" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(alert);
                              }}
                              aria-label={t('alerts.deleteTooltip')}
                              title={t('alerts.deleteTooltip')}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-5 w-5" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {alerts.totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-5 py-4 sm:flex-row">
                  <p className="text-sm text-muted-foreground">
                    {t('alerts.pageOf', { page: alerts.page, totalPages: alerts.totalPages, totalCount: alerts.total })}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={!alerts.hasPrevious || loading}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      {t('common.previous')}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={!alerts.hasNext || loading}
                    >
                      {t('common.next')}
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        onConfirm={handleDeleteConfirm}
        title={t('alerts.deleteTitle')}
        description={t('alerts.deleteDescription', { message: deleteTarget?.message })}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
}
