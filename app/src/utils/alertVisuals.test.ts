import { describe, expect, it } from 'vitest';
import { Bell, Fish, Flag, TriangleAlert } from 'lucide-react';
import { AlertKind } from '../types/alerts';
import type { MemberAlertInfo } from '../types/alerts';
import {
  ALERT_COLORS,
  ALERT_ICONS,
  FALLBACK_COLOR,
  FALLBACK_ICON,
  alertDestination,
  alertVisual,
  isSafeExternalUrl,
} from './alertVisuals';

type Target = Pick<MemberAlertInfo, 'kind' | 'articleSlug' | 'articleUnavailable' | 'externalUrl'>;

const base: Target = { kind: AlertKind.Standalone, articleSlug: null, articleUnavailable: false, externalUrl: null };

describe('alertVisuals catalog (research D6)', () => {
  it('maps exactly the 12 icon keys and 6 color keys', () => {
    expect(Object.keys(ALERT_ICONS).sort()).toEqual(
      ['alert-triangle', 'bell', 'calendar', 'file-text', 'fish', 'flag', 'info', 'megaphone', 'scale', 'ship', 'trending-down', 'trending-up'].sort(),
    );
    expect(Object.keys(ALERT_COLORS).sort()).toEqual(['blue', 'gray', 'green', 'navy', 'red', 'yellow']);
  });

  it('resolves known keys', () => {
    expect(alertVisual('flag', 'yellow')).toEqual({ Icon: Flag, color: ALERT_COLORS.yellow });
    expect(alertVisual('alert-triangle', 'red')).toEqual({ Icon: TriangleAlert, color: ALERT_COLORS.red });
    expect(alertVisual('fish', 'green').Icon).toBe(Fish);
  });

  it('falls back to a neutral icon/color for unknown, empty or prototype keys', () => {
    expect(FALLBACK_ICON).toBe(Bell);
    expect(alertVisual('rocket', 'purple')).toEqual({ Icon: FALLBACK_ICON, color: FALLBACK_COLOR });
    expect(alertVisual(null, undefined)).toEqual({ Icon: FALLBACK_ICON, color: FALLBACK_COLOR });
    expect(alertVisual('toString', 'constructor')).toEqual({ Icon: FALLBACK_ICON, color: FALLBACK_COLOR });
  });
});

describe('alertDestination', () => {
  it('Avulso does not navigate', () => {
    expect(alertDestination(base)).toEqual({ type: 'none' });
  });

  it('Notícia opens /news/{slug}', () => {
    expect(alertDestination({ ...base, kind: AlertKind.Article, articleSlug: 'safra-2026' })).toEqual({
      type: 'article',
      path: '/news/safra-2026',
    });
  });

  it('Notícia unavailable (flag or missing slug) shows the notice instead', () => {
    expect(alertDestination({ ...base, kind: AlertKind.Article, articleSlug: 'x', articleUnavailable: true })).toEqual({
      type: 'unavailable',
    });
    expect(alertDestination({ ...base, kind: AlertKind.Article, articleSlug: null })).toEqual({ type: 'unavailable' });
  });

  it('Externo opens the link; unsafe or missing links do nothing', () => {
    expect(alertDestination({ ...base, kind: AlertKind.External, externalUrl: 'https://gov.br/x' })).toEqual({
      type: 'external',
      url: 'https://gov.br/x',
    });
    expect(alertDestination({ ...base, kind: AlertKind.External, externalUrl: 'javascript:alert(1)' })).toEqual({ type: 'none' });
    expect(alertDestination({ ...base, kind: AlertKind.External, externalUrl: null })).toEqual({ type: 'none' });
  });

  it('isSafeExternalUrl accepts only absolute http(s)', () => {
    expect(isSafeExternalUrl('https://a.b')).toBe(true);
    expect(isSafeExternalUrl('/app/news/x')).toBe(false);
    expect(isSafeExternalUrl('data:text/html,hi')).toBe(false);
  });
});
