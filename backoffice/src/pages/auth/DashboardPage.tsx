import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../lib/constants';
import { ADMIN_NAMESPACE } from '../../i18n';
import { useLanguage } from '../../Contexts/LanguageContext';
import { User, KeyRound, Calendar, Mail, Shield, Activity, Users, ShieldCheck, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { BrandShapes } from '../../components/BrandShapes';

interface QuickLink {
  icon: ReactNode;
  title: string;
  description: string;
  to: string;
}

export function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { language } = useLanguage();

  const dateLocale = language === 'pt' ? 'pt-BR' : 'en-US';

  const quickLinks: QuickLink[] = [
    {
      icon: <User />,
      title: t('dashboard.viewProfile'),
      description: t('dashboard.manageInfo'),
      to: ROUTES.PROFILE,
    },
    {
      icon: <KeyRound />,
      title: t('dashboard.changePassword'),
      description: t('dashboard.updatePassword'),
      to: ROUTES.CHANGE_PASSWORD,
    },
  ];

  if (isAdmin) {
    quickLinks.push(
      {
        icon: <Users />,
        title: t('searchUsers.title'),
        description: t('searchUsers.description'),
        to: ROUTES.SEARCH_USERS,
      },
      {
        icon: <ShieldCheck />,
        title: t('roles.title'),
        description: t('roles.description'),
        to: ROUTES.ROLES,
      }
    );
  }

  const userStats = [
    {
      icon: <Mail />,
      label: t('dashboard.email'),
      value: user?.email || 'N/A',
    },
    {
      icon: <Calendar />,
      label: t('dashboard.memberSince'),
      value: user?.createdAt
        ? new Date(user.createdAt).toLocaleDateString(dateLocale, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })
        : 'N/A',
    },
    {
      icon: <Shield />,
      label: t('dashboard.accountStatus'),
      value: user?.isAdmin ? `${t('dashboard.active')} · ${t('auth.admin')}` : t('dashboard.active'),
    },
    {
      icon: <Activity />,
      label: t('dashboard.userId'),
      value: user?.userId ? String(user.userId) : 'N/A',
    },
  ];

  const rowClass = 'flex flex-col gap-2 border-b border-border py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between';

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Welcome band */}
      <section className="relative overflow-hidden rounded-2xl bg-brand-navy p-6 text-white shadow-brand-2 md:p-10">
        <BrandShapes className="absolute -right-10 -top-6 h-48 w-72 opacity-25 md:h-56 md:w-80" />
        <div className="relative max-w-2xl">
          <div className="mb-4 h-1 w-16 rounded-full bg-accent" aria-hidden="true" />
          <h1 className="mb-2 break-words font-display text-2xl font-semibold md:text-3xl">
            {t('dashboard.welcomeBack', { name: user?.name || user?.email })}
          </h1>
          <p className="text-base text-white/85 md:text-lg">{t('dashboard.manageAccount')}</p>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {userStats.map((stat) => (
          <Card key={stat.label} className="p-5">
            <div className="mb-3 flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-primary [&_svg]:h-5 [&_svg]:w-5"
                aria-hidden="true"
              >
                {stat.icon}
              </div>
              <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>
            </div>
            <p className="truncate text-base font-semibold text-foreground" title={stat.value}>
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      {/* Quick links */}
      <section aria-labelledby="dashboard-quick-actions">
        <h2 id="dashboard-quick-actions" className="mb-4 font-display text-xl font-semibold text-foreground md:text-2xl">
          {t('dashboard.quickActions')}
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {quickLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="group flex items-start gap-4 rounded-xl border border-border bg-card p-6 shadow-brand-1 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-brand-2 motion-reduce:transform-none motion-reduce:transition-none"
            >
              <div
                className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary [&_svg]:h-6 [&_svg]:w-6"
                aria-hidden="true"
              >
                {link.icon}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="mb-1 font-display text-lg font-semibold text-foreground transition-colors group-hover:text-primary">
                  {link.title}
                </h3>
                <p className="text-base text-muted-foreground">{link.description}</p>
              </div>
              <ArrowRight
                className="mt-1 h-5 w-5 flex-shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transform-none"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      {/* Account info */}
      <Card>
        <CardHeader>
          <CardTitle>{t('dashboard.accountInfo')}</CardTitle>
        </CardHeader>
        <CardContent className="pt-2">
          <div className={rowClass}>
            <span className="text-sm font-medium text-muted-foreground">{t('dashboard.fullName')}</span>
            <span className="text-base font-semibold text-foreground">{user?.name || t('dashboard.notSet')}</span>
          </div>
          <div className={rowClass}>
            <span className="text-sm font-medium text-muted-foreground">{t('dashboard.emailAddress')}</span>
            <span className="break-all text-base font-semibold text-foreground">{user?.email}</span>
          </div>
          <div className={rowClass}>
            <span className="text-sm font-medium text-muted-foreground">{t('dashboard.accountStatus')}</span>
            <span className="badge-status badge-published self-start sm:self-auto">
              <span className="badge-dot" aria-hidden="true" />
              {t('dashboard.active')}
            </span>
          </div>
          <div className={rowClass}>
            <span className="text-sm font-medium text-muted-foreground">{t('dashboard.userId')}</span>
            <span className="break-all font-mono text-sm font-semibold text-foreground">{user?.userId ?? 'N/A'}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
