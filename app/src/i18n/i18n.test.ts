import { describe, expect, it } from 'vitest';
import en from './en';
import pt from './pt';

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : flatten(value, `${prefix}${key}.`),
  );

const values = (tree: Tree): string[] =>
  Object.values(tree).flatMap((value) => (typeof value === 'string' ? [value] : values(value)));

const placeholders = (text: string): string[] => (text.match(/\{\{\s*\w+\s*\}\}/g) ?? []).map((p) => p.replace(/\s/g, '')).sort();

describe('i18n pt/en', () => {
  it('has exactly the same keys in pt and en', () => {
    expect(flatten(en as Tree).sort()).toEqual(flatten(pt as Tree).sort());
  });

  it('has no empty texts', () => {
    expect(values(pt as Tree).every((v) => v.trim().length > 0)).toBe(true);
    expect(values(en as Tree).every((v) => v.trim().length > 0)).toBe(true);
  });

  it('uses the same interpolation placeholders in both languages', () => {
    const ptKeys = flatten(pt as Tree);
    const get = (tree: Tree, path: string): string =>
      path.split('.').reduce<string | Tree>((node, key) => (node as Tree)[key] as string | Tree, tree) as string;
    ptKeys.forEach((key) => {
      expect(placeholders(get(en as Tree, key)), key).toEqual(placeholders(get(pt as Tree, key)));
    });
  });

  it('keeps no fake data from the prototype', () => {
    const all = [...values(pt as Tree), ...values(en as Tree)].join(' ');
    expect(all).not.toMatch(/Jairo|Coopesca|Carolina Mendes/);
  });
});
