import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { ROUTES, APP_NAME } from '../lib/constants';
import { ADMIN_NAMESPACE } from '../i18n';
import { cn } from '../lib/utils';
import { BrandShapes } from '../components/BrandShapes';
import { Card } from '../components/ui/Card';
import { buttonVariants } from '../components/ui/Button';
import {
  Lock,
  Users,
  Newspaper,
  CheckCircle,
  ArrowRight,
  Shield,
} from 'lucide-react';

const ICON_TILES = [
  'bg-accent-soft text-primary',
  'bg-brand-gold-soft text-brand-gold-ink',
];

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);

  const features = [
    { icon: <Lock />, title: t('home.authentication'), description: t('home.authDesc') },
    { icon: <Newspaper />, title: t('home.newsManagement'), description: t('home.newsDesc') },
    { icon: <Users />, title: t('home.userRoleManagement'), description: t('home.userRoleDesc') },
    { icon: <Shield />, title: t('home.protectedRoutes'), description: t('home.protectedRoutesDesc') },
    { icon: <CheckCircle />, title: t('home.unifiedDashboard'), description: t('home.unifiedDashboardDesc') },
  ];

  const highlights = [t('home.typescriptSupport'), t('home.responsiveDesign'), t('home.modernUI')];

  return (
    <div className="mx-auto max-w-6xl space-y-10 md:space-y-14">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-xl border border-border bg-card px-6 py-12 text-center shadow-brand-1 md:px-12 md:py-16 md:text-left">
        <BrandShapes className="absolute -right-10 -top-6 hidden w-40 min-[480px]:block md:w-72 lg:w-96" />
        <div className="relative max-w-xl">
          <img
            src="/backoffice/abipesca-logo.png"
            alt="Abipesca"
            className="mx-auto mb-6 h-20 w-auto md:mx-0 md:h-24"
          />
          <h1 className="mb-4 font-display text-4xl font-bold text-foreground md:text-5xl">{APP_NAME}</h1>
          <p className="mb-8 text-lg text-muted-foreground md:text-xl">{t('home.subtitle')}</p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row md:justify-start">
            {isAuthenticated ? (
              <Link to={ROUTES.DASHBOARD} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
                {t('home.goToDashboard')}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link to={ROUTES.REGISTER} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
                  {t('home.getStarted')}
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
                <Link to={ROUTES.LOGIN} className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
                  {t('home.signIn')}
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((feature, index) => (
          <Card key={feature.title} interactive className="p-6">
            <div
              className={cn(
                'mb-4 flex h-12 w-12 items-center justify-center rounded-lg [&_svg]:h-6 [&_svg]:w-6',
                ICON_TILES[index % ICON_TILES.length]
              )}
              aria-hidden="true"
            >
              {feature.icon}
            </div>
            <h2 className="mb-2 text-lg font-semibold text-card-foreground">{feature.title}</h2>
            <p className="text-base text-muted-foreground">{feature.description}</p>
          </Card>
        ))}
      </section>

      {/* CTA Section */}
      <section className="relative overflow-hidden rounded-xl bg-brand-navy p-8 text-center text-white md:p-12">
        <span className="mx-auto mb-5 block h-1 w-16 rounded-full bg-accent" aria-hidden="true" />
        <h2 className="mb-6 font-display text-3xl font-semibold text-white">{t('home.everythingYouNeed')}</h2>
        <ul className="mb-8 grid gap-4 md:grid-cols-3">
          {highlights.map((label) => (
            <li key={label} className="flex items-center justify-center gap-2 text-lg text-white/90">
              <CheckCircle className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
        {!isAuthenticated && (
          <Link
            to={ROUTES.REGISTER}
            className={buttonVariants({
              size: 'lg',
              className: 'bg-accent text-accent-foreground shadow-none hover:bg-accent/90',
            })}
          >
            {t('home.createAccount')}
          </Link>
        )}
      </section>
    </div>
  );
}
