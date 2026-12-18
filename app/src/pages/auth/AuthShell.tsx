import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';
import { Eyebrow } from '../../components/Eyebrow';
import { LangToggle } from '../../components/LangToggle';
import { Logo } from '../../components/Logo';
import { WaveDecoration } from '../../components/WaveDecoration';

interface AuthShellProps {
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  sub: string;
  /** Back link (register/forgot); the login has none */
  backTo?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Layout of the account screens (prototype `ScreenLogin`): waves, logo, PT/EN, big title, form */
export const AuthShell = ({ eyebrow, titleLead, titleAccent, sub, backTo, children, footer }: AuthShellProps) => {
  const { t } = useTranslation();
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-conecta-bege">
      <div aria-hidden="true" className="absolute inset-x-0 top-[max(16px,env(safe-area-inset-top))] opacity-60">
        <WaveDecoration position="top" height={140} />
      </div>

      <main className="relative z-[2] flex flex-1 flex-col px-7 pb-7 pt-[max(28px,calc(env(safe-area-inset-top)+16px))]">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {backTo ? (
              <Link
                to={backTo}
                aria-label={t('auth.back')}
                className="-ml-2 flex size-11 items-center justify-center rounded-full text-conecta-marinho hover:bg-conecta-marinho/5"
              >
                <ChevronLeft aria-hidden="true" className="size-5" />
              </Link>
            ) : null}
            <Logo className="h-9" />
          </div>
          <LangToggle />
        </div>

        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mb-1.5 mt-2 text-[32px] font-bold leading-[1.1] tracking-conecta-display text-conecta-marinho">
          {titleLead}
          <br />
          <span className="text-conecta-verde-texto">{titleAccent}</span>
        </h1>
        <p className="m-0 text-[14px] leading-normal text-conecta-cinza-texto">{sub}</p>

        <div className="mt-6 flex flex-1 flex-col">{children}</div>

        {footer ? <div className="mt-8 text-center text-[13px] text-conecta-cinza-texto">{footer}</div> : null}
      </main>
    </div>
  );
};

export default AuthShell;
