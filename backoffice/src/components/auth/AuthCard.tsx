import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NAMESPACE } from '../../i18n';
import { BrandShapes } from '../BrandShapes';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '../ui/Card';

interface AuthCardProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  showLogo?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Shell shared by the public auth pages: on >= lg a navy brand column (organic shapes) sits beside
 * the card; below lg only the card is shown, with small shapes peeking behind its top edge.
 */
export function AuthCard({ title, description, icon, showLogo = false, children, footer }: AuthCardProps) {
  const { t } = useTranslation(ADMIN_NAMESPACE);

  return (
    <div className="grid min-h-[calc(100vh-12rem)] items-stretch gap-8 lg:grid-cols-[45fr_55fr]">
      {/* Brand column (desktop only) */}
      <aside className="relative hidden overflow-hidden rounded-xl bg-brand-navy p-10 text-white shadow-brand-2 lg:flex lg:flex-col lg:justify-center xl:p-14">
        <div className="relative z-10 max-w-md">
          <span className="mb-6 block h-1 w-16 rounded-full bg-accent" aria-hidden="true" />
          <p className="font-display text-4xl font-semibold text-white">{t('auth.brandTitle')}</p>
          <p className="mt-4 text-lg text-white/85">{t('auth.brandSubtitle')}</p>
        </div>
        <BrandShapes className="absolute -bottom-8 -right-10 w-[22rem] xl:w-[26rem]" />
      </aside>

      {/* Card column */}
      <div className="flex items-center justify-center py-4 lg:py-8">
        <div className="relative w-full max-w-md">
          <BrandShapes className="absolute -right-4 -top-14 w-[120px] lg:hidden" />
          <Card className="relative p-6 shadow-brand-2 sm:p-8">
            <CardHeader className="mb-6 items-center p-0 text-center md:p-0">
              {showLogo ? (
                <img
                  src="/backoffice/abipesca-logo.png"
                  alt="Abipesca"
                  className="mx-auto mb-6 h-16 w-auto sm:h-20"
                />
              ) : (
                icon && (
                  <span
                    className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-primary [&_svg]:h-7 [&_svg]:w-7"
                    aria-hidden="true"
                  >
                    {icon}
                  </span>
                )
              )}
              <h1 className="text-center font-display text-2xl font-semibold text-card-foreground">{title}</h1>
              {description && <CardDescription className="text-center">{description}</CardDescription>}
            </CardHeader>
            <CardContent className="p-0 md:p-0">{children}</CardContent>
            {footer && (
              <CardFooter className="mt-6 flex-col gap-3 border-t border-border p-0 pt-6 text-center text-base md:p-0 md:pt-6">
                {footer}
              </CardFooter>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
