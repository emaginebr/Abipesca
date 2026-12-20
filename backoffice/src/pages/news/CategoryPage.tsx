import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  FolderOpen,
  FolderPlus,
  Loader2,
  AlertCircle,
  Inbox,
  CornerDownRight,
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
  ModalClose,
} from '../../components/ui/Modal';
import { Button, buttonVariants } from '../../components/ui/Button';
import { StateBlock } from '../../components/ui/StateBlock';
import { PageHeader } from '../../components/PageHeader';
import { inputClass, labelClass, selectClass } from '../../components/auth/FormControls';
import { useNewsCategories } from '../../hooks/useNewsCategories';
import type { CategoryNode } from '../../types/news';

/** Ids of a node and all its descendants (cannot be chosen as its new parent). */
function collectSubtreeIds(node: CategoryNode): Set<number> {
  const ids = new Set<number>();
  const walk = (n: CategoryNode) => { ids.add(n.categoryId); n.children.forEach(walk); };
  walk(node);
  return ids;
}

const rowIconButton = buttonVariants({ variant: 'ghost', size: 'icon' });
const rowDangerButton = buttonVariants({
  variant: 'ghost',
  size: 'icon',
  className: 'text-destructive hover:bg-destructive/10 hover:text-destructive',
});

export function CategoryPage() {
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { flatTree, loading, error, loadCategories, createCategory, updateCategory, deleteCategory } =
    useNewsCategories();

  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryNode | null>(null);
  const [modalName, setModalName] = useState('');
  const [modalParentId, setModalParentId] = useState<number | null>(null);
  const [modalSortOrder, setModalSortOrder] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CategoryNode | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Search keeps ancestors visible so the tree stays readable
  const visibleCategories = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return flatTree;
    const byId = new Map(flatTree.map((c) => [c.categoryId, c]));
    const keep = new Set<number>();
    flatTree.forEach((c) => {
      if (c.title.toLowerCase().includes(term) || c.slug.toLowerCase().includes(term)) {
        let current: CategoryNode | undefined = c;
        while (current && !keep.has(current.categoryId)) {
          keep.add(current.categoryId);
          current = current.parentId !== null ? byId.get(current.parentId) : undefined;
        }
      }
    });
    return flatTree.filter((c) => keep.has(c.categoryId));
  }, [flatTree, searchTerm]);

  const forbiddenParents = useMemo(
    () => (editingCategory ? collectSubtreeIds(editingCategory) : new Set<number>()),
    [editingCategory]
  );

  const openCreateModal = (parentId: number | null = null) => {
    setEditingCategory(null);
    setModalName('');
    setModalParentId(parentId);
    setModalSortOrder('');
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (category: CategoryNode) => {
    setEditingCategory(category);
    setModalName(category.title);
    setModalParentId(category.parentId);
    setModalSortOrder(String(category.sortOrder));
    setModalError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (modalLoading) return;
    setIsModalOpen(false);
    setEditingCategory(null);
  };

  const handleModalSave = async () => {
    const title = modalName.trim();
    if (!title) {
      setModalError(t('categories.nameRequired'));
      return;
    }
    const sortOrder = modalSortOrder.trim() === '' ? null : Number(modalSortOrder);
    const payload = {
      title,
      parentId: modalParentId,
      sortOrder: sortOrder !== null && Number.isFinite(sortOrder) ? sortOrder : null,
    };
    setModalLoading(true);
    setModalError(null);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.categoryId, payload);
        toast.success(t('categories.updatedSuccess'));
      } else {
        await createCategory(payload);
        toast.success(t('categories.createdSuccess'));
      }
      setIsModalOpen(false);
      setEditingCategory(null);
    } catch (err) {
      setModalError(getApiErrorMessage(err, t, 'categories.failedToSave'));
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deleteCategory(deleteTarget.categoryId);
      toast.success(t('categories.deletedSuccess'));
    } catch (err) {
      // 409 when the category has articles or subcategories: show the server message
      toast.error(getApiErrorMessage(err, t, 'categories.failedToDelete'), { duration: 8000 });
    } finally {
      setDeleteLoading(false);
      setDeleteTarget(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleModalSave();
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t('categories.title')}
        description={t('categories.pageDescription')}
        icon={<FolderOpen />}
        actions={
          <Button onClick={() => openCreateModal(null)}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            {t('categories.newCategory')}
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
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('categories.searchPlaceholder')}
              aria-label={t('categories.searchPlaceholder')}
              className={cn(inputClass, 'pl-11')}
            />
          </div>
        </div>

        <CardContent className="p-5 md:p-6">
          {loading && !modalLoading && !deleteLoading && (
            <StateBlock icon={<Loader2 className="animate-spin" />} title={t('categories.loading')} />
          )}

          {error && !loading && (
            <StateBlock
              tone="error"
              icon={<AlertCircle />}
              title={t('categories.errorLoading')}
              description={error}
              action={<Button onClick={loadCategories}>{t('common.tryAgain')}</Button>}
            />
          )}

          {!loading && !error && visibleCategories.length === 0 && (
            <StateBlock
              icon={<Inbox />}
              title={searchTerm ? t('categories.noCategoriesSearch') : t('categories.noCategories')}
              description={searchTerm ? t('categories.noSearchDescription') : t('categories.noCategoriesDescription')}
              action={
                !searchTerm ? (
                  <Button onClick={() => openCreateModal(null)}>
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    {t('categories.newCategory')}
                  </Button>
                ) : undefined
              }
            />
          )}

          {!loading && !error && visibleCategories.length > 0 && (
            <ul className="space-y-2">
              {visibleCategories.map((category) => (
                <li
                  key={category.categoryId}
                  style={{ marginLeft: `${Math.min(category.depth, 4) * 1.25}rem` }}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-accent-soft/60"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {category.depth > 0 ? (
                      <CornerDownRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <FolderOpen className="h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <span className="block break-words text-base font-medium text-foreground">
                        {category.title}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {t('categories.articleCount', { count: category.articleCount })}
                        {category.children.length > 0 && (
                          <> · {t('categories.childCount', { count: category.children.length })}</>
                        )}
                        <span className="ml-2 break-all font-mono">/{category.slug}</span>
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openCreateModal(category.categoryId)}
                      className={rowIconButton}
                      title={t('categories.addChildTooltip')}
                      aria-label={t('categories.addChildTooltip')}
                    >
                      <FolderPlus className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(category)}
                      className={rowIconButton}
                      title={t('categories.editTooltip')}
                      aria-label={t('categories.editTooltip')}
                    >
                      <Pencil className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(category)}
                      className={rowDangerButton}
                      title={t('categories.deleteTooltip')}
                      aria-label={t('categories.deleteTooltip')}
                    >
                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Modal */}
      <Modal open={isModalOpen} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>{editingCategory ? t('categories.editModal') : t('categories.createModal')}</ModalTitle>
          </ModalHeader>
          <div className="space-y-5">
            <div>
              <label htmlFor="category-name" className={labelClass}>
                {t('categories.nameLabel')}
              </label>
              <input
                id="category-name"
                type="text"
                value={modalName}
                onChange={(e) => { setModalName(e.target.value); setModalError(null); }}
                onKeyDown={handleKeyDown}
                placeholder={t('categories.namePlaceholder')}
                autoFocus
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="category-parent" className={labelClass}>
                {t('categories.parentLabel')}
              </label>
              <select
                id="category-parent"
                value={modalParentId ?? ''}
                onChange={(e) => setModalParentId(e.target.value ? Number(e.target.value) : null)}
                className={selectClass}
              >
                <option value="">{t('categories.parentNone')}</option>
                {flatTree
                  .filter((c) => !forbiddenParents.has(c.categoryId))
                  .map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {`${'\u00A0\u00A0'.repeat(c.depth)}${c.depth > 0 ? '└ ' : ''}${c.title}`}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label htmlFor="category-order" className={labelClass}>
                {t('categories.sortOrderLabel')}
              </label>
              <input
                id="category-order"
                type="number"
                min={0}
                value={modalSortOrder}
                onChange={(e) => setModalSortOrder(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('categories.sortOrderPlaceholder')}
                className={cn(inputClass, 'max-w-[10rem]')}
              />
            </div>
            {modalError && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-destructive" role="alert">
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
              {editingCategory ? t('common.update') : t('common.create')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        onConfirm={handleDelete}
        title={t('categories.deleteTitle')}
        description={t('categories.deleteDescription', { name: deleteTarget?.title })}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
}
