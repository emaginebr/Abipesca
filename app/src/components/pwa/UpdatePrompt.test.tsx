import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { describe, expect, it } from 'vitest';
import { AppUpdateProvider } from '../../Contexts/AppUpdateContext';
import i18n from '../../i18n';
import { setPwaRegisterState, updateServiceWorkerMock } from '../../test/pwaRegisterMock';
import { AppVersionRow } from './AppVersionRow';
import { UpdatePrompt } from './UpdatePrompt';

const renderWithProvider = (ui: React.ReactElement) =>
  render(
    <I18nextProvider i18n={i18n}>
      <AppUpdateProvider>{ui}</AppUpdateProvider>
    </I18nextProvider>,
  );

describe('UpdatePrompt', () => {
  it('stays hidden while there is no new version', () => {
    renderWithProvider(<UpdatePrompt />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('shows "Nova versão disponível" when a new SW is waiting', () => {
    setPwaRegisterState({ needRefresh: true });
    renderWithProvider(<UpdatePrompt />);
    expect(screen.getByText('Nova versão disponível')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agora não' })).toBeInTheDocument();
  });

  it('"Atualizar" activates the new service worker with reload', async () => {
    setPwaRegisterState({ needRefresh: true });
    renderWithProvider(<UpdatePrompt />);
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    expect(updateServiceWorkerMock).toHaveBeenCalledWith(true);
  });

  it('"Agora não" hides the notice', async () => {
    setPwaRegisterState({ needRefresh: true });
    renderWithProvider(<UpdatePrompt />);
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }));
    expect(screen.queryByText('Nova versão disponível')).not.toBeInTheDocument();
  });

  it('a failed update gives the buttons back', async () => {
    updateServiceWorkerMock.mockRejectedValueOnce(new Error('boom'));
    setPwaRegisterState({ needRefresh: true });
    renderWithProvider(<UpdatePrompt />);
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Agora não' })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeEnabled();
  });

  it('renders nothing outside the AppUpdateProvider', () => {
    const { container } = render(
      <I18nextProvider i18n={i18n}>
        <UpdatePrompt />
      </I18nextProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe('AppVersionRow', () => {
  it('shows the build version and the update action only with a new version', () => {
    renderWithProvider(<AppVersionRow />);
    expect(screen.getByText('v1.2.3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Atualizar agora' })).not.toBeInTheDocument();

    act(() => setPwaRegisterState({ needRefresh: true }));
    expect(screen.getByRole('button', { name: 'Atualizar agora' })).toBeInTheDocument();
  });
});
