import { describe, expect, it } from 'vitest';
import { isIos, isStandalone, resolvePushStatus, urlBase64ToUint8Array } from './pushService';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36';

const status = (over: Partial<Parameters<typeof resolvePushStatus>[0]>) =>
  resolvePushStatus({ supported: true, iosNotInstalled: false, serverEnabled: true, permission: 'default', subscribed: false, ...over });

describe('pushService helpers', () => {
  it('detects iOS, including iPadOS reporting as MacIntel', () => {
    expect(isIos({ userAgent: IPHONE })).toBe(true);
    expect(isIos({ userAgent: ANDROID })).toBe(false);
    expect(isIos({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true);
    expect(isIos({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 })).toBe(false);
  });

  it('detects the installed app (navigator.standalone or display-mode)', () => {
    const media = (matches: boolean) => ({ matchMedia: () => ({ matches }) as unknown as MediaQueryList });
    expect(isStandalone(media(false), { userAgent: IPHONE, standalone: true })).toBe(true);
    expect(isStandalone(media(true), { userAgent: ANDROID })).toBe(true);
    expect(isStandalone(media(false), { userAgent: ANDROID })).toBe(false);
  });

  it('decodes the VAPID public key (base64url)', () => {
    expect(Array.from(urlBase64ToUint8Array('AQID_-8'))).toEqual([1, 2, 3, 255, 239]);
  });

  it('resolves the status in priority order', () => {
    expect(status({ iosNotInstalled: true, supported: false })).toBe('ios-not-installed');
    expect(status({ supported: false })).toBe('unsupported');
    expect(status({ serverEnabled: false })).toBe('disabled');
    expect(status({ permission: 'denied' })).toBe('denied');
    expect(status({ permission: 'default' })).toBe('default');
    expect(status({ permission: 'granted', subscribed: true })).toBe('subscribed');
    expect(status({ permission: 'granted', subscribed: false })).toBe('unsubscribed');
  });
});
