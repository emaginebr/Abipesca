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
import { Card, CardContent } from '../../components/ui/Card';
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
import { hintClass, inputClass, labelClass } from '../../components/auth/FormControls';
import { useNewsTags } from '../../hooks/useNewsTags';
import type { TagInfo } from '../../types/news';

const PAGE_SIZE = 20;
const SEARCH_MIN = 2;
const DEBOUNCE_MS = 400;

const rowIconButton = buttonVariants({ variant: 'ghost', size: 'icon' });
const rowDangerButton = buttonVariants({
  variant: 'ghost',
  size: 'icon',
  className: 'text-destructive hover:bg-destructive/10 hover:text-destructive',
});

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

  const items = tags?.items ?? [];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t('tags.title')}
        description={t('tags.pageDescription')}
        icon={<TagIcon />}
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            {t('tags.newTag')}
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="border-b border-border p-5 md:p-6">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('tags.searchPlaceholder')}
              aria-label={t('tags.searchPlaceholder')}
              maxLength={100}
              className={cn(inputClass, 'pl-11')}
            />
          </div>
          {searchInput.trim().length > 0 && searchInput.trim().length < SEARCH_MIN && (
            <p className={cn(hintClass, 'mt-1.5')}>{t('tags.searchMinLength')}</p>
          )}
        </div>

        <CardContent className="p-5 md:p-6">
          {loading && !modalLoading && !deleteLoading && !mergeLoading && (
            <StateBlock icon={<Loader2 className="animate-spin" />} title={t('tags.loading')} />
          )}

          {error && !loading && (
            <StateBlock
              tone="error"
              icon={<AlertCircle />}
              title={t('tags.errorLoading')}
              description={error}
              action={<Button onClick={() => reload()}>{t('common.tryAgain')}</Button>}
            />
          )}

          {!loading && !error && items.length === 0 && (
            <StateBlock
              icon={<Inbox />}
              title={searchTerm ? t('tags.noTagsSearch') : t('tags.noTags')}
              description={searchTerm ? t('tags.noSearchDescription') : t('tags.noTagsDescription')}
              action={
                !searchTerm ? (
                  <Button onClick={openCreateModal}>
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    {t('tags.newTag')}
                  </Button>
                ) : undefined
              }
            />
          )}

          {!loading && !error && tags && items.length > 0 && (
            <>
              <ul className="space-y-2">
                {items.map((tag) => (
                  <li
                    key={tag.tagId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent-soft/60"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <TagIcon className="h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="block break-words text-base font-medium text-foreground">{tag.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {t('tags.articleCount', { count: tag.articleCount })}
                          <span className="ml-2 break-all font-mono">#{tag.slug}</span>
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openMergeModal(tag)}
                        className={rowIconButton}
                        title={t('tags.mergeTooltip')}
                        aria-label={t('tags.mergeTooltip')}
                      >
                        <GitMerge className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(tag)}
                        className={rowIconButton}
                        title={t('tags.editTooltip')}
                        aria-label={t('tags.editTooltip')}
                      >
                        <Pencil className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tag)}
                        className={rowDangerButton}
                        title={t('tags.deleteTooltip')}
                        aria-label={t('tags.deleteTooltip')}
                      >
                        <Trash2 className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {tags.totalPages > 1 && (
                <div className="mt-6 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    {t('tags.pageOf', { page: tags.page, totalPages: tags.totalPages, totalCount: tags.total })}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={!tags.hasPrevious}
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                      {t('common.previous')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={!tags.hasNext}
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

      {/* Create / Rename Modal */}
      <Modal open={isModalOpen} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>{editingTag ? t('tags.editModal') : t('tags.createModal')}</ModalTitle>
          </ModalHeader>
          <div>
            <label htmlFor="tag-name" className={labelClass}>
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
              className={inputClass}
            />
            {modalError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-destructive" role="alert">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {modalError}
              </p>
            )}
          </div>
          <ModalFooter>
            <ModalClose asChild>
              <Button type="button" variant="secondary" disabled={modalLoading}>
                {t('common.cancel')}
              </Button>
            </ModalClose>
            <Button
              type="button"
              onClick={handleModalSave}
              disabled={!modalName.trim()}
              loading={modalLoading}
            >
              {editingTag ? t('common.update') : t('common.create')}
            </Button>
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
            <label htmlFor="merge-target" className={cn(labelClass, 'mb-0')}>
              {t('tags.mergeTargetLabel')}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="merge-target"
                type="text"
                value={mergeQuery}
                onChange={(e) => setMergeQuery(e.target.value)}
                placeholder={t('tags.mergeTargetSearch')}
                className={cn(inputClass, 'pl-11')}
              />
            </div>
            <div className="max-h-60 overflow-y-auto rounded-lg border border-border">
              {mergeSearching ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
                </div>
              ) : mergeOptions.length === 0 ? (
                <p className="py-6 text-center text-base text-muted-foreground">{t('tags.mergeNoResults')}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {mergeOptions.map((tag) => {
                    const selected = mergeTarget?.tagId === tag.tagId;
                    return (
                      <li key={tag.tagId}>
                        <button
                          type="button"
                          onClick={() => setMergeTarget(tag)}
                          aria-pressed={selected}
                          className={cn(
                            'flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left text-base transition-colors',
                            selected
                              ? 'bg-accent-soft font-medium text-primary'
                              : 'text-foreground hover:bg-muted'
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {selected ? (
                              <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                            ) : (
                              <TagIcon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                            )}
                            <span className="break-words">{tag.title}</span>
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {t('tags.mergeArticles', { count: tag.articleCount })}
                          </span>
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
              <Button type="button" variant="secondary" disabled={mergeLoading}>
                {t('common.cancel')}
              </Button>
            </ModalClose>
            <Button type="button" onClick={handleMerge} disabled={!mergeTarget} loading={mergeLoading}>
              {!mergeLoading && <GitMerge className="h-5 w-5" aria-hidden="true" />}
              {t('tags.mergeTags')}
            </Button>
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
