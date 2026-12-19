import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Tag as TagIcon,
  Loader2,
  AlertCircle,
  Inbox,
  ChevronLeft,
  ChevronRight,
  GitMerge,
  Check,
} from 'lucide-react';
import { ADMIN_NAMESPACE } from '../../i18n';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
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
import { useNewsTags } from '../../hooks/useNewsTags';
import type { TagInfo } from '../../types/news';

const PAGE_SIZE = 20;
const SEARCH_MIN = 2;
const DEBOUNCE_MS = 400;

export function TagsPage() {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { page: tags, loading, error, loadTags, searchTags, createTag, updateTag, deleteTag, mergeTag } = useNewsTags();

  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<TagInfo | null>(null);
  const [modalName, setModalName] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<TagInfo | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [mergeSource, setMergeSource] = useState<TagInfo | null>(null);
  const [mergeQuery, setMergeQuery] = useState('');
  const [mergeOptions, setMergeOptions] = useState<TagInfo[]>([]);
  const [mergeTarget, setMergeTarget] = useState<TagInfo | null>(null);
  const [mergeSearching, setMergeSearching] = useState(false);
  const [mergeLoading, setMergeLoading] = useState(false);

  // Debounced search (API accepts 2..100 characters)
  useEffect(() => {
    const handle = setTimeout(() => {
      const trimmed = searchInput.trim();
      const next = trimmed.length >= SEARCH_MIN ? trimmed : '';
      if (next !== searchTerm) {
        setSearchTerm(next);
        setCurrentPage(1);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [searchInput, searchTerm]);

  const reload = () => loadTags({ q: searchTerm || null, page: currentPage, pageSize: PAGE_SIZE });

  useEffect(() => {
    loadTags({ q: searchTerm || null, page: currentPage, pageSize: PAGE_SIZE });
  }, [searchTerm, currentPage, loadTags]);

  // Merge target search
  useEffect(() => {
    if (!mergeSource) return;
    const q = mergeQuery.trim();
    let cancelled = false;
    setMergeSearching(true);
    const handle = setTimeout(() => {
      searchTags({ q: q.length >= SEARCH_MIN ? q : null, page: 1, pageSize: 20 })
        .then((result) => {
          if (!cancelled) setMergeOptions(result.items.filter((tag) => tag.tagId !== mergeSource.tagId));
        })
        .catch(() => { if (!cancelled) setMergeOptions([]); })
        .finally(() => { if (!cancelled) setMergeSearching(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(handle); };
  }, [mergeQuery, mergeSource, searchTags]);

  // --- Create / rename ---

  const openCreateModal = () => {
    setEditingTag(null);
    setModalName('');
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (tag: TagInfo) => {
    setEditingTag(tag);
    setModalName(tag.title);
    setModalError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (modalLoading) return;
    setIsModalOpen(false);
    setEditingTag(null);
  };

  const handleModalSave = async () => {
    const title = modalName.trim();
    if (!title) {
      setModalError(t('tags.nameRequired'));
      return;
    }
    setModalLoading(true);
    setModalError(null);
    try {
      if (editingTag) {
        await updateTag(editingTag.tagId, { title });
        toast.success(t('tags.updatedSuccess'));
      } else {
        await createTag({ title });
        toast.success(t('tags.createdSuccess'));
        await reload();
      }
      setIsModalOpen(false);
      setEditingTag(null);
    } catch (err) {
      setModalError(getApiErrorMessage(err, t, 'tags.failedToSave'));
    } finally {
      setModalLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleModalSave();
    }
  };

  // --- Delete ---

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteTag(deleteTarget.tagId);
      toast.success(t('tags.deletedSuccess'));
      if (tags && tags.items.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else await reload();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t, 'tags.failedToDelete'));
    } finally {
      setDeleteLoading(false);
      setDeleteTarget(null);
    }
  };

  // --- Merge ---

  const openMergeModal = (tag: TagInfo) => {
    setMergeSource(tag);
    setMergeQuery('');
    setMergeOptions([]);
    setMergeTarget(null);
  };

  const closeMergeModal = () => {
    if (mergeLoading) return;
    setMergeSource(null);
    setMergeTarget(null);
  };

  const handleMerge = async () => {
    if (!mergeSource || !mergeTarget) {
      toast.error(t('tags.mergeBothRequired'));
      return;
    }
    setMergeLoading(true);
    try {
      await mergeTag(mergeSource.tagId, mergeTarget.tagId);
      toast.success(t('tags.mergeSuccess'));
      setMergeSource(null);
      setMergeTarget(null);
      await reload();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t, 'tags.failedToMerge'));
    } finally {
      setMergeLoading(false);
    }
  };

  const fieldClass =
    'w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-4 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
  const secondaryBtn =
    'rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors';

  const items = tags?.items ?? [];

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardHeader className="p-6 pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TagIcon className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <CardTitle>{t('tags.title')}</CardTitle>
            </div>
            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              {t('tags.newTag')}
            </button>
          </div>

          <div className="mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('tags.searchPlaceholder')}
                maxLength={100}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 py-2 pl-10 pr-4 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            {searchInput.trim().length > 0 && searchInput.trim().length < SEARCH_MIN && (
              <p className="mt-1 text-xs text-gray-500">{t('tags.searchMinLength')}</p>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {loading && !modalLoading && !deleteLoading && !mergeLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
              <span className="ml-3 text-gray-600 dark:text-gray-400">{t('tags.loading')}</span>
            </div>
          )}

          {error && !loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-12 w-12 text-red-500 dark:text-red-400 mb-3" />
              <p className="text-red-600 dark:text-red-400 font-medium">{t('tags.errorLoading')}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{error}</p>
              <button
                onClick={() => reload()}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                {t('common.tryAgain')}
              </button>
            </div>
          )}

          {!loading && !error && items.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Inbox className="h-12 w-12 text-gray-400 dark:text-gray-500 mb-3" />
              <p className="text-gray-600 dark:text-gray-400 font-medium">
                {searchTerm ? t('tags.noTagsSearch') : t('tags.noTags')}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                {searchTerm ? t('tags.noSearchDescription') : t('tags.noTagsDescription')}
              </p>
              {!searchTerm && (
                <button
                  onClick={openCreateModal}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {t('tags.newTag')}
                </button>
              )}
            </div>
          )}

          {!loading && !error && tags && items.length > 0 && (
            <>
              <div className="space-y-2">
                {items.map((tag) => (
                  <div
                    key={tag.tagId}
                    className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <TagIcon className="h-5 w-5 flex-shrink-0 text-gray-400 dark:text-gray-500" />
                      <div className="min-w-0">
                        <span className="block font-medium text-gray-900 dark:text-gray-100 truncate">{tag.title}</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">
                          {t('tags.articleCount', { count: tag.articleCount })}
                          <span className="ml-2 font-mono text-gray-400">#{tag.slug}</span>
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openMergeModal(tag)}
                        className="inline-flex items-center rounded-md p-1.5 text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors"
                        title={t('tags.mergeTooltip')}
                        aria-label={t('tags.mergeTooltip')}
                      >
                        <GitMerge className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => openEditModal(tag)}
                        className="inline-flex items-center rounded-md p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        title={t('tags.editTooltip')}
                        aria-label={t('tags.editTooltip')}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(tag)}
                        className="inline-flex items-center rounded-md p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        title={t('tags.deleteTooltip')}
                        aria-label={t('tags.deleteTooltip')}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {tags.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 pt-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t('tags.pageOf', { page: tags.page, totalPages: tags.totalPages, totalCount: tags.total })}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={!tags.hasPrevious}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        tags.hasPrevious
                          ? 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                          : 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
                      )}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {t('common.previous')}
                    </button>
                    <button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={!tags.hasNext}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        tags.hasNext
                          ? 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                          : 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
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

      {/* Create / Rename Modal */}
      <Modal open={isModalOpen} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>{editingTag ? t('tags.editModal') : t('tags.createModal')}</ModalTitle>
          </ModalHeader>
          <div>
            <label htmlFor="tag-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('tags.nameLabel')}
            </label>
            <input
              id="tag-name"
              type="text"
              value={modalName}
              onChange={(e) => { setModalName(e.target.value); setModalError(null); }}
              onKeyDown={handleKeyDown}
              placeholder={t('tags.namePlaceholder')}
              autoFocus
              className={fieldClass}
            />
            {modalError && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{modalError}</p>}
          </div>
          <ModalFooter>
            <ModalClose asChild>
              <button type="button" disabled={modalLoading} className={secondaryBtn}>
                {t('common.cancel')}
              </button>
            </ModalClose>
            <button
              type="button"
              onClick={handleModalSave}
              disabled={modalLoading || !modalName.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {modalLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingTag ? t('common.update') : t('common.create')}
            </button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Merge Modal */}
      <Modal open={mergeSource !== null} onOpenChange={(open) => { if (!open) closeMergeModal(); }}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>{t('tags.mergeIntoTitle', { name: mergeSource?.title })}</ModalTitle>
            <ModalDescription>{t('tags.mergeDescription')}</ModalDescription>
          </ModalHeader>
          <div className="space-y-3">
            <label htmlFor="merge-target" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t('tags.mergeTargetLabel')}
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="merge-target"
                type="text"
                value={mergeQuery}
                onChange={(e) => setMergeQuery(e.target.value)}
                placeholder={t('tags.mergeTargetSearch')}
                className={cn(fieldClass, 'pl-10')}
              />
            </div>
            <div className="max-h-60 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700">
              {mergeSearching ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                </div>
              ) : mergeOptions.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-500">{t('tags.mergeNoResults')}</p>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {mergeOptions.map((tag) => {
                    const selected = mergeTarget?.tagId === tag.tagId;
                    return (
                      <li key={tag.tagId}>
                        <button
                          type="button"
                          onClick={() => setMergeTarget(tag)}
                          aria-pressed={selected}
                          className={cn(
                            'flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors',
                            selected
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                              : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700/50'
                          )}
                        >
                          <span className="flex items-center gap-2">
                            {selected ? <Check className="h-4 w-4" /> : <TagIcon className="h-4 w-4 text-gray-400" />}
                            {tag.title}
                          </span>
                          <span className="text-xs text-gray-400">{t('tags.mergeArticles', { count: tag.articleCount })}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
          <ModalFooter>
            <ModalClose asChild>
              <button type="button" disabled={mergeLoading} className={secondaryBtn}>
                {t('common.cancel')}
              </button>
            </ModalClose>
            <button
              type="button"
              onClick={handleMerge}
              disabled={mergeLoading || !mergeTarget}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {mergeLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitMerge className="h-4 w-4" />}
              {t('tags.mergeTags')}
            </button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        onConfirm={handleDelete}
        title={t('tags.deleteTitle')}
        description={t('tags.deleteDescription', { name: deleteTarget?.title })}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
}
