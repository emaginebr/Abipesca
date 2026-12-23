import type { AlertCategoryRef, MemberAlertInfo } from '../types/alerts';

/**
 * Category chips of the Alerts tab (specs/014-alert-categories FR-009/FR-010): pure helpers so the
 * filter works the same over the online list and the offline cache.
 */

/** Distinct categories present in the alerts, sorted alphabetically (pt-BR) by title. */
export const buildCategoryChips = (alerts: readonly MemberAlertInfo[]): AlertCategoryRef[] => {
  const byId = new Map<number, AlertCategoryRef>();
  for (const alert of alerts) {
    const category = alert.category;
    if (category && !byId.has(category.categoryId)) {
      byId.set(category.categoryId, { categoryId: category.categoryId, title: category.title });
    }
  }
  return [...byId.values()].sort(
    (a, b) => a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base' }) || a.categoryId - b.categoryId,
  );
};

/** Alerts of the category; `null` ("Todos") returns every alert, including those without category. */
export const filterByCategory = (alerts: readonly MemberAlertInfo[], categoryId: number | null): MemberAlertInfo[] =>
  categoryId === null ? [...alerts] : alerts.filter((alert) => alert.category?.categoryId === categoryId);
