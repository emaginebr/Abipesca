import { API_BASE, ApiError, TOKEN_STORAGE_KEY } from './authService';
import type { PushConfigInfo, PushSubscriptionInfo } from '../types/alerts';

/**
 * Push state of this device:
 * - `unsupported`: browser without Service Worker / Push API / Notification
 * - `ios-not-installed`: iPhone/iPad in Safari without "Add to Home Screen" (push needs the installed app)
 * - `disabled`: push turned off on the server (`GET /push/config` → enabled=false)
 * - `denied`: the member blocked notifications
 * - `default`: not decided yet (invite)
 * - `subscribed`: permission granted and this device is subscribed
 * - `unsubscribed`: permission granted but not subscribed (turned off in the profile)
 */
export type PushStatus = 'unsupported' | 'ios-not-installed' | 'disabled' | 'denied' | 'default' | 'subscribed' | 'unsubscribed';

/** localStorage key: the member dismissed the invite ("Agora não") on this device */
export const PUSH_DISMISSED_KEY = 'conecta_push_dismissed';

interface NavigatorLike {
  userAgent: string;
  platform?: string;
  maxTouchPoints?: number;
  standalone?: boolean;
}

/** iPhone/iPad (including iPadOS that reports itself as a Mac with touch) */
export const isIos = (nav: NavigatorLike): boolean =>
  /iPad|iPhone|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1);

/** App opened from the home screen (installed PWA) */
export const isStandalone = (win: Pick<Window, 'matchMedia'> | undefined, nav: NavigatorLike): boolean => {
  if (nav.standalone === true) return true;
  try {
    return win?.matchMedia?.('(display-mode: standalone)').matches === true;
  } catch {
    return false;
  }
};

/** Browser has what Web Push needs */
export const isPushSupported = (): boolean =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

/** VAPID public key (base64url) → bytes for `applicationServerKey` */
export const urlBase64ToUint8Array = (base64: string): Uint8Array<ArrayBuffer> => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(normalized);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
};

/** `PushSubscription` → body of POST /me/push-subscriptions */
export const toSubscriptionInfo = (subscription: PushSubscription): PushSubscriptionInfo | null => {
  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!json.endpoint || !p256dh || !auth) return null;
  return { endpoint: json.endpoint, keys: { p256dh, auth } };
};

/**
 * Pure decision of the push state (tested): order matters — no support first, then iOS without
 * install, then the server switch, then the browser permission.
 */
export const resolvePushStatus = (input: {
  supported: boolean;
  iosNotInstalled: boolean;
  serverEnabled: boolean;
  permission: NotificationPermission;
  subscribed: boolean;
}): PushStatus => {
  if (input.iosNotInstalled) return 'ios-not-installed';
  if (!input.supported) return 'unsupported';
  if (!input.serverEnabled) return 'disabled';
  if (input.permission === 'denied') return 'denied';
  if (input.permission === 'default') return 'default';
  return input.subscribed ? 'subscribed' : 'unsubscribed';
};

/**
 * Push Service — Web Push of the Conecta app (specs/013-member-alerts, research D1/D7/D8):
 * `GET /push/config`, `POST`/`DELETE /me/push-subscriptions`. The service worker is the one
 * registered by vite-plugin-pwa (push handlers come from public/push-sw.js via importScripts).
 */
export class PushService {
  private configPromise: Promise<PushConfigInfo> | null = null;

  private headers(withAuth: boolean): Record<string, string> {
    const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
    if (withAuth) {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  private async handleResponse(response: Response): Promise<void> {
    if (!response.ok) throw new ApiError(`HTTP ${response.status}`, response.status, []);
  }

  /** True on iPhone/iPad when the app is not installed on the home screen */
  isIosNotInstalled(): boolean {
    if (typeof navigator === 'undefined') return false;
    return isIos(navigator) && !isStandalone(typeof window === 'undefined' ? undefined : window, navigator as NavigatorLike);
  }

  /** GET /push/config (anonymous); cached per session, a failure is retried on the next call */
  async getConfig(): Promise<PushConfigInfo> {
    if (!this.configPromise) {
      this.configPromise = fetch(`${API_BASE}/push/config`, { method: 'GET', headers: this.headers(false) })
        .then(async (response) => {
          await this.handleResponse(response);
          const data = (await response.json()) as Partial<PushConfigInfo>;
          return { enabled: data.enabled === true && !!data.vapidPublicKey, vapidPublicKey: data.vapidPublicKey ?? '' };
        })
        .catch((err: unknown) => {
          this.configPromise = null;
          throw err;
        });
    }
    return this.configPromise;
  }

  private async getRegistration(): Promise<ServiceWorkerRegistration | null> {
    if (!isPushSupported()) return null;
    // No SW in dev (devOptions.enabled=false): getRegistration resolves undefined instead of hanging
    return (await navigator.serviceWorker.getRegistration()) ?? null;
  }

  /** Current subscription of this device (null when none / unsupported) */
  async getSubscription(): Promise<PushSubscription | null> {
    try {
      const registration = await this.getRegistration();
      return (await registration?.pushManager.getSubscription()) ?? null;
    } catch {
      return null;
    }
  }

  /** Current push state of this device */
  async getStatus(): Promise<PushStatus> {
    const supported = isPushSupported();
    const iosNotInstalled = this.isIosNotInstalled();
    if (!supported || iosNotInstalled) {
      return resolvePushStatus({ supported, iosNotInstalled, serverEnabled: false, permission: 'default', subscribed: false });
    }
    let serverEnabled = false;
    try {
      serverEnabled = (await this.getConfig()).enabled;
    } catch {
      serverEnabled = false;
    }
    const subscription = serverEnabled ? await this.getSubscription() : null;
    return resolvePushStatus({
      supported,
      iosNotInstalled,
      serverEnabled,
      permission: Notification.permission,
      subscribed: subscription !== null,
    });
  }

  /**
   * Asks the permission (only after an explicit tap), subscribes with the VAPID key and registers
   * the device on the backend. Returns the resulting status.
   */
  async subscribe(): Promise<PushStatus> {
    if (!isPushSupported()) return 'unsupported';
    if (this.isIosNotInstalled()) return 'ios-not-installed';
    const config = await this.getConfig();
    if (!config.enabled) return 'disabled';

    const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permission === 'denied') return 'denied';
    if (permission !== 'granted') return 'default';

    const registration = await this.getRegistration();
    if (!registration) throw new Error('service worker not registered');
    const ready = registration.active ? registration : await navigator.serviceWorker.ready;

    let subscription = await ready.pushManager.getSubscription();
    if (!subscription) {
      subscription = await ready.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey),
      });
    }
    const info = toSubscriptionInfo(subscription);
    if (!info) throw new Error('invalid push subscription');

    const response = await fetch(`${API_BASE}/me/push-subscriptions`, {
      method: 'POST',
      headers: this.headers(true),
      body: JSON.stringify(info),
    });
    await this.handleResponse(response);
    localStorage.removeItem(PUSH_DISMISSED_KEY);
    return 'subscribed';
  }

  /**
   * Removes this device: `DELETE /me/push-subscriptions` and `subscription.unsubscribe()`.
   * On logout pass the token read **before** clearing the session (the lookup of the subscription
   * is async, the token would already be gone). Best effort: never throws.
   */
  async unsubscribe(token: string | null = localStorage.getItem(TOKEN_STORAGE_KEY)): Promise<void> {
    if (!isPushSupported()) return;
    const subscription = await this.getSubscription();
    if (!subscription) return;
    try {
      if (token) {
        await fetch(`${API_BASE}/me/push-subscriptions`, {
          method: 'DELETE',
          headers: { ...this.headers(false), Authorization: `Bearer ${token}` },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
          keepalive: true,
        });
      }
    } catch {
      // Offline or server error: the backend drops the subscription when the push service answers 404/410
    }
    try {
      await subscription.unsubscribe();
    } catch {
      // ignore
    }
  }

  /** The member chose "Agora não" on the invite */
  isInviteDismissed(): boolean {
    return localStorage.getItem(PUSH_DISMISSED_KEY) === '1';
  }

  dismissInvite(): void {
    localStorage.setItem(PUSH_DISMISSED_KEY, '1');
  }
}

export const pushService = new PushService();
export default PushService;
