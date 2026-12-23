import { describe, expect, it } from 'vitest';
import { AlertKind } from '../types/alerts';
import type { AlertCategoryRef, MemberAlertInfo } from '../types/alerts';
import { buildCategoryChips, filterByCategory } from './alertCategories';

const make = (alertId: number, category: AlertCategoryRef | null | undefined): MemberAlertInfo => ({
  alertId,
  kind: AlertKind.Standalone,
  message: `Alerta ${alertId}`,
  category,
  icon: 'bell',
  color: 'green',
  articleSlug: null,
  articleUnavailable: false,
  externalUrl: null,
  publishedAt: '2026-12-01T12:00:00Z',
  isNew: false,
});

const mercado = { categoryId: 3, title: 'Mercado' };
const setor = { categoryId: 7, title: 'Setor' };
const regulacao = { categoryId: 5, title: 'Regulação' };
const aquicultura = { categoryId: 9, title: 'Aquicultura' };

describe('buildCategoryChips', () => {
  it('returns an empty list when no alert has a category', () => {
    expect(buildCategoryChips([])).toEqual([]);
    expect(buildCategoryChips([make(1, null), make(2, undefined)])).toEqual([]);
  });

  it('returns distinct categories sorted alphabetically (pt-BR) by title', () => {
    const alerts = [make(1, setor), make(2, mercado), make(3, null), make(4, regulacao), make(5, mercado), make(6, aquicultura)];
    expect(buildCategoryChips(alerts).map((c) => c.title)).toEqual(['Aquicultura', 'Mercado', 'Regulação', 'Setor']);
  });

  it('sorts accented titles as pt-BR and ignores case', () => {
    const alerts = [make(1, { categoryId: 1, title: 'Óleo' }), make(2, { categoryId: 2, title: 'ostras' }), make(3, { categoryId: 4, title: 'Pesca' })];
    expect(buildCategoryChips(alerts).map((c) => c.title)).toEqual(['Óleo', 'ostras', 'Pesca']);
  });

  it('keeps one chip per categoryId with categoryId and title only', () => {
    const chips = buildCategoryChips([make(1, mercado), make(2, { ...mercado })]);
    expect(chips).toEqual([{ categoryId: 3, title: 'Mercado' }]);
  });
});

describe('filterByCategory', () => {
  const alerts = [make(1, mercado), make(2, null), make(3, setor), make(4, mercado), make(5, undefined)];

  it('"Todos" (null) returns every alert, including those without category', () => {
    expect(filterByCategory(alerts, null).map((a) => a.alertId)).toEqual([1, 2, 3, 4, 5]);
  });

  it('returns only the alerts of the category, preserving order', () => {
    expect(filterByCategory(alerts, 3).map((a) => a.alertId)).toEqual([1, 4]);
    expect(filterByCategory(alerts, 7).map((a) => a.alertId)).toEqual([3]);
  });

  it('returns an empty list for a category without alerts', () => {
    expect(filterByCategory(alerts, 99)).toEqual([]);
  });

  it('does not mutate the input list', () => {
    const copy = [...alerts];
    filterByCategory(alerts, null).pop();
    expect(alerts).toEqual(copy);
  });
});
