import { useCallback, useSyncExternalStore } from 'react';
import { isIos, isStandalone } from '../Services/pushService';

/**
 * "Install the app" offer of this device:
 * - `prompt`: the browser fired `beforeinstallprompt` (Chrome/Edge/Android) and the event is kept
 * - `ios`: iPhone/iPad not opened from the home screen (no event there; manual "Add to Home Screen")
 * - `null`: already installed/standalone, dismissed on this device, or nothing to offer
 */
export type InstallMode = 'prompt' | 'ios' | null;

/** localStorage key: the member dismissed the install invite ("Agora não"/"Entendi") on this device */
export const INSTALL_DISMISSED_KEY = 'conecta_install_dismissed';

/** Chromium-only event, not in lib.dom */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Module state: the event may fire before React renders, so it is captured at module load
// (main.tsx imports this module for its side effect).
let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
let registered = false;
const listeners = new Set<() => void>();

const emit = (): void => {
  listeners.forEach((listener) => listener());
};

const onBeforeInstallPrompt = (event: Event): void => {
  event.preventDefault(); // no mini-infobar: the app shows its own card
  deferredPrompt = event as BeforeInstallPromptEvent;
  emit();
};

const onAppInstalled = (): void => {
  deferredPrompt = null;
  installed = true;
  emit();
};

const registerListeners = (): void => {
  if (registered || typeof window === 'undefined') return;
  registered = true;
  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
  window.addEventListener('appinstalled', onAppInstalled);
};

registerListeners();

const isDismissed = (): boolean => {
  try {
    return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * How this device can install the app, ignoring "Agora não" (the profile row is always there):
 * `prompt` (native dialog available), `ios` (manual "Add to Home Screen"), `manual` (other browsers:
 * browser menu) or `installed` (already installed / opened from the home screen).
 */
export type InstallAvailability = 'prompt' | 'ios' | 'manual' | 'installed';

export const getInstallAvailability = (): InstallAvailability => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'installed';
  if (installed || isStandalone(window, navigator)) return 'installed';
  if (deferredPrompt) return 'prompt';
  if (isIos(navigator)) return 'ios';
  return 'manual';
};

/** Offer of the floating card (pure read of module state + environment); primitive, so stable for useSyncExternalStore */
export const getInstallMode = (): InstallMode => {
  if (isDismissed()) return null;
  const availability = getInstallAvailability();
  return availability === 'prompt' || availability === 'ios' ? availability : null;
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getServerSnapshot = (): InstallMode => null;

/** Opens the native install dialog; the event can be used only once, so it is always dropped */
export const promptInstall = async (): Promise<'accepted' | 'dismissed' | null> => {
  const event = deferredPrompt;
  if (!event) return null;
  try {
    await event.prompt();
    const choice = await event.userChoice;
    return choice.outcome;
  } finally {
    deferredPrompt = null;
    emit();
  }
};

export const dismissInstall = (): void => {
  try {
    localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
  } catch {
    // storage unavailable: hidden for this session only
    installed = true;
  }
  emit();
};

/** Tests only: forget the captured event and the installed flag */
export const resetInstallPromptState = (): void => {
  deferredPrompt = null;
  installed = false;
  emit();
};

export interface InstallPrompt {
  mode: InstallMode;
  availability: InstallAvailability;
  install: () => Promise<'accepted' | 'dismissed' | null>;
  dismiss: () => void;
}

/** Install offer of this device for the floating card (InstallPrompt) */
export const useInstallPrompt = (): InstallPrompt => {
  const mode = useSyncExternalStore(subscribe, getInstallMode, getServerSnapshot);
  const availability = useSyncExternalStore(subscribe, getInstallAvailability, () => 'installed' as const);
  const install = useCallback(() => promptInstall(), []);
  const dismiss = useCallback(() => dismissInstall(), []);
  return { mode, availability, install, dismiss };
};

export default useInstallPrompt;
