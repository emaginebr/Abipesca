import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { BellOff, BellRing, Info, Smartphone } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '../Button';
import { pushService } from '../../Services/pushService';
import type { PushStatus } from '../../Services/pushService';
import { usePushStatus } from '../../hooks/usePushStatus';

const Notice = ({ Icon, title, body }: { Icon: LucideIcon; title: string; body: string }) => (
  <div
    role="note"
    className="mx-[18px] flex items-start gap-3 rounded-conecta-md border border-conecta-marinho/[0.06] bg-white/70 px-3.5 py-3"
  >
    <Icon aria-hidden="true" className="mt-0.5 size-[18px] shrink-0 text-conecta-azul" strokeWidth={1.8} />
    <span className="min-w-0">
      <span className="block font-conecta-display text-[13px] font-semibold text-conecta-marinho">{title}</span>
      <span className="mt-0.5 block text-[12px] leading-snug text-conecta-cinza-texto">{body}</span>
    </span>
  </div>
);

/**
 * Card of the Alerts tab about push on this device (spec US2 scenarios 1 and 5): invite while not
 * decided (the browser prompt only opens after "Ativar"); short explanations for iOS without install,
 * blocked permission and unsupported browsers; nothing when push is on, off by the member or
 * disabled on the server.
 */
export const PushPrompt = () => {
  const { t } = useTranslation();
  const { status, busy, enable } = usePushStatus();
  const [dismissed, setDismissed] = useState(() => pushService.isInviteDismissed());

  if (status === null) return null;

  const visible: Record<PushStatus, boolean> = {
    default: !dismissed,
    'ios-not-installed': !dismissed,
    denied: true,
    unsupported: true,
    disabled: false,
    subscribed: false,
    unsubscribed: false,
  };
  if (!visible[status]) return null;

  if (status === 'ios-not-installed') return <Notice Icon={Smartphone} title={t('push.iosTitle')} body={t('push.iosBody')} />;
  if (status === 'denied') return <Notice Icon={BellOff} title={t('push.deniedTitle')} body={t('push.deniedBody')} />;
  if (status === 'unsupported') return <Notice Icon={Info} title={t('push.unsupportedTitle')} body={t('push.unsupportedBody')} />;

  const onEnable = async () => {
    try {
      const next = await enable();
      if (next === 'subscribed') toast.success(t('push.enabled'));
    } catch {
      toast.error(t('push.failed'));
    }
  };

  const onDismiss = () => {
    pushService.dismissInvite();
    setDismissed(true);
  };

  return (
    <section
      aria-labelledby="push-invite-title"
      className="relative mx-[18px] overflow-hidden rounded-conecta-lg bg-gradient-to-br from-conecta-marinho to-conecta-marinho-2 px-4 py-4 text-white shadow-conecta-2"
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-conecta-amarelo/20">
          <BellRing className="size-5 text-conecta-amarelo" strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="push-invite-title" className="m-0 font-conecta-display text-[15px] font-semibold tracking-conecta-title text-white">
            {t('push.inviteTitle')}
          </h2>
          <p className="m-0 mt-1 text-[12.5px] leading-snug text-white/75">{t('push.inviteBody')}</p>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" size="sm" className="!text-white/80 hover:!bg-white/10" onClick={onDismiss} disabled={busy}>
          {t('push.notNow')}
        </Button>
        <Button size="sm" loading={busy} loadingText={t('push.enabling')} onClick={() => void onEnable()}>
          {t('push.enable')}
        </Button>
      </div>
    </section>
  );
};

export default PushPrompt;
