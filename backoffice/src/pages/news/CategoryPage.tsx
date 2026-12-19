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
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalClose,
} from '../../components/ui/Modal';
import { useNewsCategories } from '../../hooks/useNewsCategories';
import type { CategoryNode } from '../../types/news';

/** Ids of a node and all its descendants (cannot be chosen as its new parent). */
function collectSubtreeIds(node: CategoryNode): Set<number> {
  const ids = new Set<number>();
  const walk = (n: CategoryNode) => { ids.add(n.categoryId); n.children.forEach(walk); };
  walk(node);
  return ids;
}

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

  const fieldClass =
    'w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-4 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardHeader className="p-6 pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FolderOpen className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <CardTitle>{t('categories.title')}</CardTitle>
            </div>
            <button
              onClick={() => openCreateModal(null)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              {t('categories.newCategory')}
            </button>
          </div>

          <div className="mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t('categories.searchPlaceholder')}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 py-2 pl-10 pr-4 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {loading && !modalLoading && !deleteLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
              <span className="ml-3 text-gray-600 dark:text-gray-400">{t('categories.loading')}</span>
            </div>
          )}

          {error && !loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-12 w-12 text-red-500 dark:text-red-400 mb-3" />
              <p className="text-red-600 dark:text-red-400 font-medium">{t('categories.errorLoading')}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{error}</p>
              <button
                onClick={loadCategories}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                {t('common.tryAgain')}
              </button>
            </div>
          )}

          {!loading && !error && visibleCategories.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Inbox className="h-12 w-12 text-gray-400 dark:text-gray-500 mb-3" />
              <p className="text-gray-600 dark:text-gray-400 font-medium">
                {searchTerm ? t('categories.noCategoriesSearch') : t('categories.noCategories')}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                {searchTerm ? t('categories.noSearchDescription') : t('categories.noCategoriesDescription')}
              </p>
              {!searchTerm && (
                <button
                  onClick={() => openCreateModal(null)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  {t('categories.newCategory')}
                </button>
              )}
            </div>
          )}

          {!loading && !error && visibleCategories.length > 0 && (
            <div className="space-y-2">
              {visibleCategories.map((category) => (
                <div
                  key={category.categoryId}
                  style={{ marginLeft: `${category.depth * 1.5}rem` }}
                  className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {category.depth > 0 ? (
                      <CornerDownRight className="h-5 w-5 flex-shrink-0 text-gray-300 dark:text-gray-600" />
                    ) : (
                      <FolderOpen className="h-5 w-5 flex-shrink-0 text-gray-400 dark:text-gray-500" />
                    )}
                    <div className="min-w-0">
                      <span className="block font-medium text-gray-900 dark:text-gray-100 truncate">
                        {category.title}
                      </span>
                      <span className="block text-xs text-gray-500 dark:text-gray-400">
                        {t('categories.articleCount', { count: category.articleCount })}
                        {category.children.length > 0 && (
                          <> · {t('categories.childCount', { count: category.children.length })}</>
                        )}
                        <span className="ml-2 font-mono text-gray-400">/{category.slug}</span>
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openCreateModal(category.categoryId)}
                      className="inline-flex items-center rounded-md p-1.5 text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                      title={t('categories.addChildTooltip')}
                      aria-label={t('categories.addChildTooltip')}
                    >
                      <FolderPlus className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openEditModal(category)}
                      className="inline-flex items-center rounded-md p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      title={t('categories.editTooltip')}
                      aria-label={t('categories.editTooltip')}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(category)}
                      className="inline-flex items-center rounded-md p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      title={t('categories.deleteTooltip')}
                      aria-label={t('categories.deleteTooltip')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Modal */}
      <Modal open={isModalOpen} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <ModalContent className="max-w-md">
          <ModalHeader>
            <ModalTitle>{editingCategory ? t('categories.editModal') : t('categories.createModal')}</ModalTitle>
          </ModalHeader>
          <div className="space-y-4">
            <div>
              <label htmlFor="category-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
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
                className={fieldClass}
              />
            </div>
            <div>
              <label htmlFor="category-parent" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {t('categories.parentLabel')}
              </label>
              <select
                id="category-parent"
                value={modalParentId ?? ''}
                onChange={(e) => setModalParentId(e.target.value ? Number(e.target.value) : null)}
                className={fieldClass}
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
              <label htmlFor="category-order" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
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
                className={cn(fieldClass, 'max-w-[8rem]')}
              />
            </div>
            {modalError && <p className="text-sm text-red-600 dark:text-red-400">{modalError}</p>}
          </div>
          <ModalFooter>
            <ModalClose asChild>
              <button
                type="button"
                disabled={modalLoading}
                className="rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors"
              >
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
              {editingCategory ? t('common.update') : t('common.create')}
            </button>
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
