import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  AlertCircle,
  Inbox,
  Trash2,
  Search,
  X,
  Send,
  CalendarClock,
  EyeOff,
  Archive,
  ArchiveRestore,
  FileCheck,
  Undo2,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { useLanguage } from '../../Contexts/LanguageContext';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { Card, CardContent } from '../../components/ui/Card';
import { AiPromptModal } from '../../components/ai/AiPromptModal';
import { getAiErrorMessage } from '../../components/ai/aiError';
import { useAiStatus } from '../../components/ai/useAiStatus';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
  ModalClose,
} from '../../components/ui/Modal';
import { Button, buttonVariants } from '../../components/ui/Button';
import { StateBlock } from '../../components/ui/StateBlock';
import { PageHeader } from '../../components/PageHeader';
import { inputClass, labelClass, selectClass } from '../../components/auth/FormControls';
import { useNewsArticles } from '../../hooks/useNewsArticles';
import { useNewsCategories } from '../../hooks/useNewsCategories';
import { ArticleStatus, type ArticleAction, type ArticleSummaryInfo } from '../../types/news';

const PAGE_SIZE = 10;
const SEARCH_MIN = 2;
const SEARCH_DEBOUNCE_MS = 400;

/** Status badge classes (registered in index.css, design-spec §4.9). */
const statusBadge: Record<number, string> = {
  [ArticleStatus.Draft]: 'badge-draft',
  [ArticleStatus.Review]: 'badge-review',
  [ArticleStatus.Scheduled]: 'badge-scheduled',
  [ArticleStatus.Published]: 'badge-published',
  [ArticleStatus.Archived]: 'badge-archived',
};

/** UI actions on a row: the API transitions plus "schedule" (publish with a date) and "delete". */
type RowAction = ArticleAction | 'schedule' | 'delete';

interface RowActionDef {
  action: RowAction;
  icon: LucideIcon;
  labelKey: string;
  destructive?: boolean;
}

const ACTION_DEFS: Record<RowAction, Omit<RowActionDef, 'action'>> = {
  publish: { icon: Send, labelKey: 'articles.actionPublish' },
  schedule: { icon: CalendarClock, labelKey: 'articles.actionSchedule' },
  submit: { icon: FileCheck, labelKey: 'articles.actionSubmit' },
  reject: { icon: Undo2, labelKey: 'articles.actionReject' },
  unpublish: { icon: EyeOff, labelKey: 'articles.actionUnpublish' },
  archive: { icon: Archive, labelKey: 'articles.actionArchive' },
  restore: { icon: ArchiveRestore, labelKey: 'articles.actionRestore' },
  delete: { icon: Trash2, labelKey: 'articles.deleteTooltip', destructive: true },
};

/** Actions allowed by the backend state machine (Article.cs) for each status. */
const ACTIONS_BY_STATUS: Record<number, RowAction[]> = {
  [ArticleStatus.Draft]: ['publish', 'schedule', 'submit', 'delete'],
  [ArticleStatus.Review]: ['publish', 'schedule', 'reject', 'delete'],
  [ArticleStatus.Scheduled]: ['publish', 'schedule', 'unpublish'],
  [ArticleStatus.Published]: ['unpublish', 'archive'],
  [ArticleStatus.Archived]: ['restore'],
};

const SUCCESS_KEYS: Record<Exclude<ArticleAction, 'publish'>, string> = {
  unpublish: 'articles.unpublishedSuccess',
  archive: 'articles.archivedSuccess',
  restore: 'articles.restoredSuccess',
  submit: 'articles.submittedSuccess',
  reject: 'articles.rejectedSuccess',
};

/** Value for <input type="datetime-local"> in local time. */
function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ArticleListPage() {
  const navigate = useNavigate();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { language } = useLanguage();
  const { page: articles, loading, error, loadArticles, publishArticle, transitionArticle, deleteArticle } =
    useNewsArticles();
  const { flatTree, loadCategories } = useNewsCategories();

  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ArticleSummaryInfo | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState<ArticleSummaryInfo | null>(null);
  const [scheduleValue, setScheduleValue] = useState('');
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const { status: aiStatus, refresh: refreshAiStatus } = useAiStatus();
  const { generateArticle } = useNewsArticles();
  const [aiOpen, setAiOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiWithCover, setAiWithCover] = useState(false);

  const handleGenerateArticle = async (prompt: string) => {
    setAiBusy(true);
    try {
      const result = await generateArticle(prompt, aiWithCover && aiStatus.imageEnabled);
      result.warnings.forEach((warning) => toast.warning(warning));
      toast.success(t('ai.draftCreated'));
      setAiOpen(false);
      navigate(ROUTES.ARTICLES_EDIT(String(result.article.articleId)));
    } catch (err) {
      toast.error(getAiErrorMessage(err, t));
      refreshAiStatus();
    } finally {
      setAiBusy(false);
    }
  };

  const dateLocale = language === 'pt' ? 'pt-BR' : 'en-US';

  const statusLabels: Record<number, string> = useMemo(() => ({
    [ArticleStatus.Draft]: t('articles.statusDraft'),
    [ArticleStatus.Review]: t('articles.statusReview'),
    [ArticleStatus.Scheduled]: t('articles.statusScheduled'),
    [ArticleStatus.Published]: t('articles.statusPublished'),
    [ArticleStatus.Archived]: t('articles.statusArchived'),
  }), [t]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Debounced text search (the API accepts 2..100 characters)
  useEffect(() => {
    const handle = setTimeout(() => {
      const trimmed = searchInput.trim();
      const next = trimmed.length >= SEARCH_MIN ? trimmed : '';
      if (next !== searchTerm) {
        setSearchTerm(next);
        setCurrentPage(1);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [searchInput, searchTerm]);

  const reload = () =>
    loadArticles({
      page: currentPage,
      pageSize: PAGE_SIZE,
      status: statusFilter,
      categoryId: categoryFilter,
      q: searchTerm || null,
    });

  useEffect(() => {
    loadArticles({
      page: currentPage,
      pageSize: PAGE_SIZE,
      status: statusFilter,
      categoryId: categoryFilter,
      q: searchTerm || null,
    });
  }, [currentPage, statusFilter, categoryFilter, searchTerm, loadArticles]);

  const hasFilters = statusFilter !== null || categoryFilter !== null || searchInput.trim() !== '';

  const clearFilters = () => {
    setStatusFilter(null);
    setCategoryFilter(null);
    setSearchInput('');
    setSearchTerm('');
    setCurrentPage(1);
  };

  const formatDate = (date?: string | null, withTime = false) => {
    if (!date) return '-';
    return new Date(date).toLocaleString(dateLocale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  };

  const runAction = async (article: ArticleSummaryInfo, action: RowAction) => {
    if (action === 'delete') {
      setDeleteTarget(article);
      return;
    }
    if (action === 'schedule') {
      const base = article.status === ArticleStatus.Scheduled && article.publishedAt
        ? new Date(article.publishedAt)
        : new Date(Date.now() + 60 * 60 * 1000);
      setScheduleValue(toLocalInputValue(base));
      setScheduleError(null);
      setScheduleTarget(article);
      return;
    }
    setBusyId(article.articleId);
    try {
      if (action === 'publish') {
        await publishArticle(article.articleId, null);
        toast.success(t('articles.publishedSuccess'));
      } else {
        await transitionArticle(article.articleId, action);
        toast.success(t(SUCCESS_KEYS[action]));
      }
      // Status filter may hide the row now
      if (statusFilter !== null) await reload();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t, 'articles.actionFailed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleScheduleConfirm = async () => {
    if (!scheduleTarget) return;
    if (!scheduleValue) {
      setScheduleError(t('articles.scheduleDateRequired'));
      return;
    }
    const date = new Date(scheduleValue);
    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      setScheduleError(t('articles.scheduleDateFuture'));
      return;
    }
    setBusyId(scheduleTarget.articleId);
    try {
      await publishArticle(scheduleTarget.articleId, date.toISOString());
      toast.success(t('articles.scheduledSuccess', { date: formatDate(date.toISOString(), true) }));
      setScheduleTarget(null);
      if (statusFilter !== null) await reload();
    } catch (err) {
      setScheduleError(getApiErrorMessage(err, t, 'articles.actionFailed'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteArticle(deleteTarget.articleId);
      toast.success(t('articles.deleteSuccess'));
      if (articles && articles.items.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t, 'articles.failedToDelete'));
    } finally {
      setDeleteLoading(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={t('articles.title')}
        description={t('articles.pageDescription')}
        icon={<FileText />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {aiStatus.textEnabled && (
              <Button
                variant="secondary"
                onClick={() => setAiOpen(true)}
                disabled={aiStatus.textRemaining <= 0}
                title={t('ai.remaining', { count: aiStatus.textRemaining })}
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                {t('ai.generateArticle')}
              </Button>
            )}
            <Button onClick={() => navigate(ROUTES.ARTICLES_NEW)}>
              <Plus className="h-5 w-5" aria-hidden="true" />
              {t('articles.newArticle')}
            </Button>
          </div>
        }
      />

      <Card className="overflow-hidden">
        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-border p-5 md:flex-row md:items-center md:p-6">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('articles.searchPlaceholder')}
              aria-label={t('articles.searchPlaceholder')}
              maxLength={100}
              className={cn(inputClass, 'pl-11')}
            />
          </div>
          <select
            aria-label={t('articles.tableStatus')}
            value={statusFilter ?? ''}
            onChange={(e) => { setStatusFilter(e.target.value ? Number(e.target.value) : null); setCurrentPage(1); }}
            className={cn(selectClass, 'md:w-auto')}
          >
            <option value="">{t('articles.filterStatusAll')}</option>
            {Object.values(ArticleStatus).map((s) => (
              <option key={s} value={s}>{statusLabels[s]}</option>
            ))}
          </select>
          <select
            aria-label={t('articles.tableCategory')}
            value={categoryFilter ?? ''}
            onChange={(e) => { setCategoryFilter(e.target.value ? Number(e.target.value) : null); setCurrentPage(1); }}
            className={cn(selectClass, 'md:w-auto md:max-w-xs')}
          >
            <option value="">{t('articles.filterCategoryAll')}</option>
            {flatTree.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {`${'\u00A0\u00A0'.repeat(c.depth)}${c.depth > 0 ? '└ ' : ''}${c.title}`}
              </option>
            ))}
          </select>
          {hasFilters && (
            <Button type="button" variant="ghost" onClick={clearFilters}>
              <X className="h-5 w-5" aria-hidden="true" />
              {t('articles.clearFilters')}
            </Button>
          )}
        </div>

        <CardContent className="p-0 md:p-0">
          {/* Loading State */}
          {loading && (
            <StateBlock
              icon={<Loader2 className="animate-spin" />}
              title={t('articles.loading')}
            />
          )}

          {/* Error State */}
          {error && !loading && (
            <StateBlock
              tone="error"
              icon={<AlertCircle />}
              title={t('articles.errorLoading')}
              description={error}
              action={<Button onClick={() => reload()}>{t('common.tryAgain')}</Button>}
            />
          )}

          {/* Empty State */}
          {!loading && !error && articles && articles.items.length === 0 && (
            <StateBlock
              icon={<Inbox />}
              title={t('articles.noArticles')}
              description={hasFilters ? t('articles.noArticlesFiltered') : t('articles.noArticlesDescription')}
              action={
                hasFilters ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    <X className="h-5 w-5" aria-hidden="true" />
                    {t('articles.clearFilters')}
                  </Button>
                ) : (
                  <Button onClick={() => navigate(ROUTES.ARTICLES_NEW)}>
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    {t('articles.newArticle')}
                  </Button>
                )
              }
            />
          )}

          {/* Articles List */}
          {!loading && !error && articles && articles.items.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">{t('articles.tableTitle')}</th>
                      <th scope="col" className="hidden md:table-cell">{t('articles.tableCategory')}</th>
                      <th scope="col">{t('articles.tableStatus')}</th>
                      <th scope="col" className="hidden md:table-cell">{t('articles.tableDate')}</th>
                      <th scope="col" className="text-right">{t('articles.tableActions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articles.items.map((article) => (
                      <tr
                        key={article.articleId}
                        onClick={() => navigate(ROUTES.ARTICLES_EDIT(String(article.articleId)))}
                        className="cursor-pointer"
                      >
                        <td className="min-w-[16rem]">
                          <div className="flex items-center gap-3">
                            {article.coverImageUrl ? (
                              <img
                                src={article.coverImageUrl}
                                alt=""
                                className="h-11 w-11 flex-shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <div
                                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-muted"
                                aria-hidden="true"
                              >
                                <FileText className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="block break-words text-base font-medium text-foreground">
                                {article.title}
                              </span>
                              <span className="block truncate text-xs text-muted-foreground">
                                {article.author?.name}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="hidden text-muted-foreground md:table-cell">
                          {article.category?.title || '-'}
                        </td>
                        <td>
                          <span className={cn('badge-status', statusBadge[article.status] ?? 'badge-draft')}>
                            <span className="badge-dot" aria-hidden="true" />
                            {statusLabels[article.status] || t('articles.statusUnknown')}
                          </span>
                        </td>
                        <td className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                          {formatDate(article.publishedAt, article.status === ArticleStatus.Scheduled)}
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {busyId === article.articleId ? (
                              <span className="inline-flex h-11 w-11 items-center justify-center">
                                <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
                              </span>
                            ) : (
                              (ACTIONS_BY_STATUS[article.status] ?? ['delete']).map((action) => {
                                const def = ACTION_DEFS[action];
                                const Icon = def.icon;
                                const label =
                                  action === 'unpublish' && article.status === ArticleStatus.Scheduled
                                    ? t('articles.actionUnschedule')
                                    : t(def.labelKey);
                                return (
                                  <button
                                    key={action}
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); runAction(article, action); }}
                                    className={buttonVariants({
                                      variant: 'ghost',
                                      size: 'icon',
                                      className: def.destructive
                                        ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
                                        : undefined,
                                    })}
                                    title={label}
                                    aria-label={label}
                                  >
                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {articles.totalPages > 1 && (
                <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    {t('articles.pageOf', { page: articles.page, totalPages: articles.totalPages, totalCount: articles.total })}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={!articles.hasPrevious}
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      {t('common.previous')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={!articles.hasNext}
                    >
                      {t('common.next')}
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <AiPromptModal
        open={aiOpen}
        onOpenChange={setAiOpen}
        title={t('ai.generateArticleTitle')}
        description={t('ai.generateArticleDescription')}
        placeholder={t('ai.generateArticlePlaceholder')}
        submitLabel={t('ai.generate')}
        remaining={aiStatus.textRemaining}
        busy={aiBusy}
        onSubmit={handleGenerateArticle}
      >
        {aiStatus.imageEnabled && (
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={aiWithCover}
              onChange={(e) => setAiWithCover(e.target.checked)}
              disabled={aiBusy}
              className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
            />
            {t('ai.withCover')}
          </label>
        )}
      </AiPromptModal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        onConfirm={handleDeleteConfirm}
        title={t('articles.deleteTitle')}
        description={t('articles.deleteDescription', { title: deleteTarget?.title })}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deleteLoading}
      />

      {/* Schedule Modal */}
      <Modal open={scheduleTarget !== null} onOpenChange={(open) => { if (!open) setScheduleTarget(null); }}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>{t('articles.scheduleTitle')}</ModalTitle>
            <ModalDescription>
              {t('articles.scheduleDescription', { title: scheduleTarget?.title })}
            </ModalDescription>
          </ModalHeader>
          <label htmlFor="schedule-date" className={labelClass}>
            {t('articles.scheduleDateLabel')}
          </label>
          <input
            id="schedule-date"
            type="datetime-local"
            value={scheduleValue}
            min={toLocalInputValue(new Date())}
            onChange={(e) => { setScheduleValue(e.target.value); setScheduleError(null); }}
            aria-invalid={scheduleError ? true : undefined}
            className={cn(inputClass, scheduleError && 'border-destructive')}
          />
          {scheduleError && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-destructive" role="alert">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {scheduleError}
            </p>
          )}
          <ModalFooter>
            <ModalClose asChild>
              <Button type="button" variant="secondary">
                {t('common.cancel')}
              </Button>
            </ModalClose>
            <Button type="button" onClick={handleScheduleConfirm} loading={busyId !== null}>
              {busyId === null && <CalendarClock className="h-5 w-5" aria-hidden="true" />}
              {t('articles.actionSchedule')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
