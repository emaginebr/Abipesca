import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { newsService } from '../Services/newsService';
import type { CategoryInfo, CategoryInsertInfo, CategoryNode } from '../types/news';

export interface NewsCategoriesContextType {
  // State
  categories: CategoryInfo[];
  /** Tree built from parentId, children ordered by sortOrder/title */
  tree: CategoryNode[];
  /** Tree flattened in display order (each node carries its depth) */
  flatTree: CategoryNode[];
  loading: boolean;
  error: string | null;
  // State management
  loadCategories: () => Promise<void>;
  clearError: () => void;
  // API methods (throw NewsApiError on failure; reload the list on success)
  createCategory: (data: CategoryInsertInfo) => Promise<CategoryInfo>;
  updateCategory: (categoryId: number, data: CategoryInsertInfo) => Promise<CategoryInfo>;
  deleteCategory: (categoryId: number) => Promise<void>;
}

const NewsCategoriesContext = createContext<NewsCategoriesContextType | undefined>(undefined);

/** Builds the category tree from the flat list (orphans become roots). */
export function buildCategoryTree(categories: CategoryInfo[]): CategoryNode[] {
  const nodes = new Map<number, CategoryNode>();
  categories.forEach((c) => nodes.set(c.categoryId, { ...c, depth: 0, children: [] }));
  const roots: CategoryNode[] = [];
  nodes.forEach((node) => {
    const parent = node.parentId !== null ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  });
  const sort = (list: CategoryNode[], depth: number) => {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
    list.forEach((n) => {
      n.depth = depth;
      sort(n.children, depth + 1);
    });
  };
  sort(roots, 0);
  return roots;
}

/** Flattens a tree in display order. */
export function flattenCategoryTree(tree: CategoryNode[]): CategoryNode[] {
  const out: CategoryNode[] = [];
  const walk = (list: CategoryNode[]) => list.forEach((n) => { out.push(n); walk(n.children); });
  walk(tree);
  return out;
}

export const NewsCategoriesProvider = ({ children }: { children: ReactNode }) => {
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleError = useCallback((err: unknown): never => {
    setError(err instanceof Error ? err.message : 'Unknown error');
    throw err;
  }, []);

  const loadCategories = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      setCategories(await newsService.listCategories());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const createCategory = useCallback(
    async (data: CategoryInsertInfo): Promise<CategoryInfo> => {
      try {
        const created = await newsService.createCategory(data);
        await loadCategories();
        return created;
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError, loadCategories]
  );

  const updateCategory = useCallback(
    async (categoryId: number, data: CategoryInsertInfo): Promise<CategoryInfo> => {
      try {
        const updated = await newsService.updateCategory(categoryId, data);
        await loadCategories();
        return updated;
      } catch (err) {
        return handleError(err);
      }
    },
    [handleError, loadCategories]
  );

  const deleteCategory = useCallback(
    async (categoryId: number): Promise<void> => {
      try {
        await newsService.deleteCategory(categoryId);
        setCategories((prev) => prev.filter((c) => c.categoryId !== categoryId));
      } catch (err) {
        handleError(err);
      }
    },
    [handleError]
  );

  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const flatTree = useMemo(() => flattenCategoryTree(tree), [tree]);

  const value = useMemo<NewsCategoriesContextType>(
    () => ({
      categories, tree, flatTree, loading, error,
      loadCategories, clearError, createCategory, updateCategory, deleteCategory,
    }),
    [categories, tree, flatTree, loading, error, loadCategories, clearError, createCategory, updateCategory, deleteCategory]
  );

  return <NewsCategoriesContext.Provider value={value}>{children}</NewsCategoriesContext.Provider>;
};

export default NewsCategoriesContext;
