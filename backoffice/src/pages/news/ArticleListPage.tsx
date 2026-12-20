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
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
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
import { useNewsArticles } from '../../hooks/useNewsArticles';
import { useNewsCategories } from '../../hooks/useNewsCategories';
import { ArticleStatus, type ArticleAction, type ArticleSummaryInfo } from '../../types/news';

const PAGE_SIZE = 10;
const SEARCH_MIN = 2;
const SEARCH_DEBOUNCE_MS = 400;

const statusColors: Record<number, string> = {
  [ArticleStatus.Draft]: 'bg-gray-100 text-gray-800',
  [ArticleStatus.Review]: 'bg-yellow-100 text-yellow-800',
  [ArticleStatus.Scheduled]: 'bg-blue-100 text-blue-800',
  [ArticleStatus.Published]: 'bg-green-100 text-green-800',
  [ArticleStatus.Archived]: 'bg-purple-100 text-purple-800',
};

/** UI actions on a row: the API transitions plus "schedule" (publish with a date) and "delete". */
type RowAction = ArticleAction | 'schedule' | 'delete';

interface RowActionDef {
  action: RowAction;
  icon: LucideIcon;
  labelKey: string;
  hover: string;
}

const ACTION_DEFS: Record<RowAction, Omit<RowActionDef, 'action'>> = {
  publish: { icon: Send, labelKey: 'articles.actionPublish', hover: 'hover:text-green-600 hover:bg-green-50' },
  schedule: { icon: CalendarClock, labelKey: 'articles.actionSchedule', hover: 'hover:text-blue-600 hover:bg-blue-50' },
  submit: { icon: FileCheck, labelKey: 'articles.actionSubmit', hover: 'hover:text-yellow-600 hover:bg-yellow-50' },
  reject: { icon: Undo2, labelKey: 'articles.actionReject', hover: 'hover:text-orange-600 hover:bg-orange-50' },
  unpublish: { icon: EyeOff, labelKey: 'articles.actionUnpublish', hover: 'hover:text-orange-600 hover:bg-orange-50' },
  archive: { icon: Archive, labelKey: 'articles.actionArchive', hover: 'hover:text-purple-600 hover:bg-purple-50' },
  restore: { icon: ArchiveRestore, labelKey: 'articles.actionRestore', hover: 'hover:text-blue-600 hover:bg-blue-50' },
  delete: { icon: Trash2, labelKey: 'articles.deleteTooltip', hover: 'hover:text-red-600 hover:bg-red-50' },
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

  const selectClass =
    'rounded-lg border border-gray-300 bg-white py-2 px-3 text-sm text-gray-900 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue';

  return (
    <div className="max-w-6xl mx-auto">
      <Card>
        <CardHeader className="p-6 pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8 text-brand-blue" />
              <CardTitle>{t('articles.title')}</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              {aiStatus.textEnabled && (
                <button
                  onClick={() => setAiOpen(true)}
                  disabled={aiStatus.textRemaining <= 0}
                  title={t('ai.remaining', { count: aiStatus.textRemaining })}
                  className="inline-flex items-center gap-2 rounded-lg border border-brand-orange px-4 py-2 text-sm font-medium text-brand-orange hover:bg-orange-50 disabled:opacity-50 transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  {t('ai.generateArticle')}
                </button>
              )}
              <button
                onClick={() => navigate(ROUTES.ARTICLES_NEW)}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 transition-colors"
              >
                <Plus className="h-4 w-4" />
                {t('articles.newArticle')}
              </button>
            </div>
          </div>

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
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={aiWithCover}
                  onChange={(e) => setAiWithCover(e.target.checked)}
                  disabled={aiBusy}
                  className="h-4 w-4 rounded border-gray-300 text-brand-blue focus:ring-brand-blue"
                />
                {t('ai.withCover')}
              </label>
            )}
          </AiPromptModal>

          {/* Filters */}
          <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('articles.searchPlaceholder')}
                maxLength={100}
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-500 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
              />
            </div>
            <select
              aria-label={t('articles.tableStatus')}
              value={statusFilter ?? ''}
              onChange={(e) => { setStatusFilter(e.target.value ? Number(e.target.value) : null); setCurrentPage(1); }}
              className={selectClass}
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
              className={cn(selectClass, 'md:max-w-xs')}
            >
              <option value="">{t('articles.filterCategoryAll')}</option>
              {flatTree.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {`${'\u00A0\u00A0'.repeat(c.depth)}${c.depth > 0 ? '└ ' : ''}${c.title}`}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X className="h-4 w-4" />
                {t('articles.clearFilters')}
              </button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-brand-blue" />
              <span className="ml-3 text-gray-600">{t('articles.loading')}</span>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mb-3" />
              <p className="text-red-600 font-medium">{t('articles.errorLoading')}</p>
              <p className="text-sm text-gray-500 mt-1">{error}</p>
              <button
                onClick={() => reload()}
                className="mt-4 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 transition-colors"
              >
                {t('common.tryAgain')}
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && articles && articles.items.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Inbox className="h-12 w-12 text-gray-400 mb-3" />
              <p className="text-gray-600 font-medium">{t('articles.noArticles')}</p>
              <p className="text-sm text-gray-500 mt-1">
                {hasFilters ? t('articles.noArticlesFiltered') : t('articles.noArticlesDescription')}
              </p>
              {hasFilters ? (
                <button
                  onClick={clearFilters}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <X className="h-4 w-4" />
                  {t('articles.clearFilters')}
                </button>
              ) : (
                <button
                  onClick={() => navigate(ROUTES.ARTICLES_NEW)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {t('articles.newArticle')}
                </button>
              )}
            </div>
          )}

          {/* Articles List */}
          {!loading && !error && articles && articles.items.length > 0 && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        {t('articles.tableTitle')}
                      </th>
                      <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        {t('articles.tableCategory')}
                      </th>
                      <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        {t('articles.tableStatus')}
                      </th>
                      <th className="pb-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        {t('articles.tableDate')}
                      </th>
                      <th className="pb-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        {t('articles.tableActions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {articles.items.map((article) => (
                      <tr
                        key={article.articleId}
                        onClick={() => navigate(ROUTES.ARTICLES_EDIT(String(article.articleId)))}
                        className="cursor-pointer hover:bg-gray-50 transition-colors"
                      >
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            {article.coverImageUrl ? (
                              <img
                                src={article.coverImageUrl}
                                alt={article.title}
                                className="h-10 w-10 rounded-md object-cover flex-shrink-0"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-md bg-gray-100 flex items-center justify-center flex-shrink-0">
                                <FileText className="h-5 w-5 text-gray-400" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <span className="block font-medium text-brand-navy truncate max-w-xs">
                                {article.title}
                              </span>
                              <span className="block text-xs text-gray-500 truncate max-w-xs">
                                {article.author?.name}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 pr-4 text-sm text-gray-600">
                          {article.category?.title || '-'}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={cn(
                              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                              statusColors[article.status] || 'bg-gray-100 text-gray-800'
                            )}
                          >
                            {statusLabels[article.status] || t('articles.statusUnknown')}
                          </span>
                        </td>
                        <td className="py-4 pr-4 text-sm text-gray-600">
                          {formatDate(article.publishedAt, article.status === ArticleStatus.Scheduled)}
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {busyId === article.articleId ? (
                              <Loader2 className="h-4 w-4 animate-spin text-brand-blue" />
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
                                    className={cn(
                                      'inline-flex items-center rounded-md p-1.5 text-gray-400 transition-colors',
                                      def.hover
                                    )}
                                    title={label}
                                    aria-label={label}
                                  >
                                    <Icon className="h-4 w-4" />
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
                <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
                  <p className="text-sm text-gray-600">
                    {t('articles.pageOf', { page: articles.page, totalPages: articles.totalPages, totalCount: articles.total })}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={!articles.hasPrevious}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        articles.hasPrevious ? 'text-brand-navy hover:bg-gray-100' : 'text-gray-400 cursor-not-allowed'
                      )}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {t('common.previous')}
                    </button>
                    <button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={!articles.hasNext}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        articles.hasNext ? 'text-brand-navy hover:bg-gray-100' : 'text-gray-400 cursor-not-allowed'
                      )}
                    >
                      {t('common.next')}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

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
          <label htmlFor="schedule-date" className="mb-1 block text-sm font-medium text-gray-700">
            {t('articles.scheduleDateLabel')}
          </label>
          <input
            id="schedule-date"
            type="datetime-local"
            value={scheduleValue}
            min={toLocalInputValue(new Date())}
            onChange={(e) => { setScheduleValue(e.target.value); setScheduleError(null); }}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
          />
          {scheduleError && <p className="mt-2 text-sm text-red-600">{scheduleError}</p>}
          <ModalFooter>
            <ModalClose asChild>
              <button
                type="button"
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                {t('common.cancel')}
              </button>
            </ModalClose>
            <button
              type="button"
              onClick={handleScheduleConfirm}
              disabled={busyId !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {busyId !== null && <Loader2 className="h-4 w-4 animate-spin" />}
              <CalendarClock className="h-4 w-4" />
              {t('articles.actionSchedule')}
            </button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
