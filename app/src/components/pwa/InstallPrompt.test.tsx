import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppUpdateProvider } from '../../Contexts/AppUpdateContext';
import { INSTALL_DISMISSED_KEY, resetInstallPromptState } from '../../hooks/useInstallPrompt';
import i18n from '../../i18n';
import { setPwaRegisterState } from '../../test/pwaRegisterMock';
import { InstallPrompt } from './InstallPrompt';
import { getInstallAvailability } from '../../hooks/useInstallPrompt';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

const renderPrompt = () =>
  render(
    <I18nextProvider i18n={i18n}>
      <AppUpdateProvider>
        <InstallPrompt aboveTabBar />
      </AppUpdateProvider>
    </I18nextProvider>,
  );

/** Fake Chromium `beforeinstallprompt` with spies for prompt/userChoice */
const fireBeforeInstallPrompt = (outcome: 'accepted' | 'dismissed' = 'accepted') => {
  const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: ReturnType<typeof vi.fn>;
    userChoice: Promise<{ outcome: string; platform: string }>;
  };
  event.prompt = vi.fn(async () => undefined);
  event.userChoice = Promise.resolve({ outcome, platform: 'web' });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
};

const setStandalone = (matches: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({ matches: matches && query === '(display-mode: standalone)', media: query }) as MediaQueryList,
  });
};

afterEach(() => {
  resetInstallPromptState();
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, 'matchMedia');
});

describe('InstallPrompt', () => {
  it('stays hidden when there is nothing to offer', () => {
    renderPrompt();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('shows the card after beforeinstallprompt and "Instalar" opens the native dialog', async () => {
    renderPrompt();
    const event = fireBeforeInstallPrompt();
    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByRole('region', { name: 'Instale o app ABIPESCA Conecta' })).toBeInTheDocument();
    expect(screen.getByText('Acesse mais rápido pela tela inicial e receba os alertas mesmo com o app fechado.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    expect(event.prompt).toHaveBeenCalledTimes(1);
    // the event can be used only once: the card goes away
    expect(screen.queryByText('Instale o app ABIPESCA Conecta')).not.toBeInTheDocument();
  });

  it('"Agora não" hides the card and remembers it on this device', async () => {
    renderPrompt();
    fireBeforeInstallPrompt();
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }));
    expect(screen.queryByText('Instale o app ABIPESCA Conecta')).not.toBeInTheDocument();
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe('1');

    fireBeforeInstallPrompt();
    expect(screen.queryByText('Instale o app ABIPESCA Conecta')).not.toBeInTheDocument();
  });

  it('shows the Add to Home Screen instructions on iPhone Safari', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
    renderPrompt();
    expect(screen.getByText('Toque em Compartilhar e depois em "Adicionar à Tela de Início".')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Instalar' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Entendi' }));
    expect(screen.queryByText('Instale o app ABIPESCA Conecta')).not.toBeInTheDocument();
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe('1');
  });

  it('shows nothing when the app is already installed (standalone)', () => {
    setStandalone(true);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
    renderPrompt();
    fireBeforeInstallPrompt();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('hides after appinstalled', () => {
    renderPrompt();
    fireBeforeInstallPrompt();
    expect(screen.getByText('Instale o app ABIPESCA Conecta')).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(screen.queryByText('Instale o app ABIPESCA Conecta')).not.toBeInTheDocument();
  });

  it('waits while the update notice is on screen', () => {
    setPwaRegisterState({ needRefresh: true });
    renderPrompt();
    fireBeforeInstallPrompt();
    expect(screen.queryByText('Instale o app ABIPESCA Conecta')).not.toBeInTheDocument();
  });
});

describe('getInstallAvailability (profile row)', () => {
  it('keeps offering the install after "Agora não" on the card', () => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
    fireBeforeInstallPrompt();
    expect(getInstallAvailability()).toBe('prompt');
  });

  it('falls back to the browser menu when there is no native dialog', () => {
    expect(getInstallAvailability()).toBe('manual');
  });

  it('reports installed when opened from the home screen', () => {
    setStandalone(true);
    expect(getInstallAvailability()).toBe('installed');
  });

  it('reports ios on iPhone/iPad', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
    expect(getInstallAvailability()).toBe('ios');
  });
});
