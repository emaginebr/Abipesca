import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Bell, CheckCircle2, ChevronRight, Download, Globe, KeyRound, LogOut, Mail } from 'lucide-react';
import { usePushStatus } from '../hooks/usePushStatus';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSignOut } from '../Contexts/ConectaAuthProvider';
import { LangToggle } from '../components/LangToggle';
import { WaveDecoration } from '../components/WaveDecoration';
import { AppVersionRow } from '../components/pwa/AppVersionRow';
import { initials } from '../utils/format';

const RowIcon = ({ Icon, color }: { Icon: LucideIcon; color: string }) => (
  <span
    aria-hidden="true"
    className="flex size-9 shrink-0 items-center justify-center rounded-conecta-sm"
    style={{ backgroundColor: `${color}1A` }}
  >
    <Icon className="size-[18px]" style={{ color }} strokeWidth={1.8} />
  </span>
);

const RowText = ({ label, sub }: { label: string; sub?: string }) => (
  <span className="min-w-0 flex-1">
    <span className="block font-conecta-display text-[14px] font-semibold tracking-[-0.01em] text-conecta-marinho">{label}</span>
    {sub ? <span className="mt-0.5 block truncate text-[12px] text-conecta-cinza-texto">{sub}</span> : null}
  </span>
);

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-5">
    <h2 className="m-0 mb-2 ml-1 font-conecta-display text-[12px] font-semibold uppercase tracking-conecta-eyebrow text-conecta-cinza-texto">
      {title}
    </h2>
    <div className="divide-y divide-conecta-divider overflow-hidden rounded-conecta-card border border-conecta-marinho/[0.04] bg-white shadow-conecta-1">
      {children}
    </div>
  </section>
);

/**
 * "Notificações" on/off for this device (specs/013-member-alerts US2). Hidden when push is disabled
 * on the server; disabled with an explanation when the device cannot receive push.
 */
const NotificationsRow = () => {
  const { t } = useTranslation();
  const { status, busy, enable, disable } = usePushStatus();

  if (status === null || status === 'disabled') return null;

  const on = status === 'subscribed';
  const available = status === 'subscribed' || status === 'unsubscribed' || status === 'default';
  const sub = available ? t('profile.notificationsSub') : t('profile.notificationsUnavailable');

  const onToggle = async () => {
    try {
      if (on) {
        await disable();
        toast.success(t('push.disabled'));
      } else {
        const next = await enable();
        if (next === 'subscribed') toast.success(t('push.enabled'));
        else if (next === 'denied') toast.error(t('push.deniedTitle'), { description: t('push.deniedBody') });
      }
    } catch {
      toast.error(t('push.failed'));
    }
  };

  return (
    <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">
      <RowIcon Icon={Bell} color="#FF9F1C" />
      <RowText label={t('profile.notifications')} sub={sub} />
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={t('profile.notifications')}
        disabled={!available || busy}
        onClick={() => void onToggle()}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
          on ? 'bg-conecta-verde-texto' : 'bg-conecta-cinza-60'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block size-5 rounded-full bg-white shadow-conecta-1 transition-transform duration-150 ${on ? 'translate-x-6' : 'translate-x-1'}`}
        />
      </button>
    </div>
  );
};

/**
 * "Instalar o app" — always on the profile (even after "Agora não" on the floating card):
 * native dialog when the browser offers it, steps for iPhone/iPad or the browser menu otherwise,
 * "App instalado" when opened from the home screen.
 */
const InstallAppRow = () => {
  const { t } = useTranslation();
  const { availability, install } = useInstallPrompt();

  if (availability === 'installed') {
    return (
      <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">
        <RowIcon Icon={CheckCircle2} color="#009E7F" />
        <RowText label={t('pwa.install.installedLabel')} sub={t('pwa.install.installedSub')} />
      </div>
    );
  }

  if (availability === 'prompt') {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex min-h-[64px] w-full items-center gap-3 px-4 py-3 text-left hover:bg-conecta-bege/60"
      >
        <RowIcon Icon={Download} color="#004E7C" />
        <RowText label={t('pwa.install.profileLabel')} sub={t('pwa.install.profileSub')} />
        <ChevronRight aria-hidden="true" className="size-4 text-conecta-cinza-60" />
      </button>
    );
  }

  return (
    <div className="flex min-h-[64px] items-start gap-3 px-4 py-3">
      <RowIcon Icon={Download} color="#004E7C" />
      <span className="min-w-0 flex-1">
        <span className="block font-conecta-display text-[14px] font-semibold tracking-[-0.01em] text-conecta-marinho">
          {t('pwa.install.profileLabel')}
        </span>
        <span className="mt-0.5 block text-[12px] leading-snug text-conecta-cinza-texto">
          {availability === 'ios' ? t('pwa.install.iosBody') : t('pwa.install.manualSub')}
        </span>
      </span>
    </div>
  );
};

/**
 * Profile (prototype `ScreenProfile`) with real data only: name, e-mail, language, notifications on
 * this device, change password, app version and sign out. Fake counters, company, plan and theme are
 * not shown.
 */
export const ProfilePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const signOut = useSignOut();

  const onSignOut = () => {
    signOut();
    toast.success(t('profile.loggedOut'));
    navigate('/login', { replace: true });
  };

  return (
    <div className="px-[18px] pt-1">
      <h1 className="sr-only">{t('profile.title')}</h1>

      <section className="relative overflow-hidden rounded-conecta-lg bg-gradient-to-br from-conecta-marinho to-conecta-marinho-2 px-5 py-6 text-white shadow-conecta-3">
        <div aria-hidden="true" className="absolute inset-x-0 top-2 opacity-40">
          <WaveDecoration position="top" height={80} dark />
        </div>
        <div className="relative flex items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-[72px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-conecta-verde to-conecta-verde-claro font-conecta-display text-[24px] font-bold text-white shadow-conecta-2"
          >
            {initials(user?.name)}
          </span>
          <div className="min-w-0">
            <p className="m-0 truncate font-conecta-display text-[19px] font-bold tracking-conecta-title text-white">{user?.name}</p>
            <p className="m-0 mt-1 truncate text-[13px] text-white/70">{user?.email}</p>
          </div>
        </div>
      </section>

      <Group title={t('profile.account')}>
        <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">
          <RowIcon Icon={Mail} color="#009E7F" />
          <RowText label={t('profile.email')} sub={user?.email} />
        </div>
        <Link to="/change-password" className="flex min-h-[64px] items-center gap-3 px-4 py-3 hover:bg-conecta-bege/60">
          <RowIcon Icon={KeyRound} color="#004E7C" />
          <RowText label={t('profile.changePassword')} sub={t('profile.changePasswordSub')} />
          <ChevronRight aria-hidden="true" className="size-4 text-conecta-cinza-60" />
        </Link>
      </Group>

      <Group title={t('profile.preferences')}>
        <div className="flex min-h-[64px] items-center gap-3 px-4 py-3">
          <RowIcon Icon={Globe} color="#009E7F" />
          <RowText label={t('profile.language')} sub={t('profile.languageName')} />
          <LangToggle />
        </div>
        <NotificationsRow />
      </Group>

      <Group title={t('profile.about')}>
        <InstallAppRow />
        <AppVersionRow />
      </Group>

      <button
        type="button"
        onClick={onSignOut}
        className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-conecta-card border border-conecta-marinho/[0.04] bg-white font-conecta-display text-[14px] font-semibold tracking-[-0.01em] text-conecta-danger shadow-conecta-1 hover:bg-conecta-danger/5"
      >
        <LogOut aria-hidden="true" className="size-4" />
        {t('profile.logout')}
      </button>

      <p className="m-0 mt-3.5 text-center text-[11px] text-conecta-cinza-texto">
        {t('app.footer', { year: new Date().getFullYear() })}
      </p>
    </div>
  );
};

export default ProfilePage;
