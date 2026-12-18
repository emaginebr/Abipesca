import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../lib/constants';
import { ADMIN_NAMESPACE } from '../../i18n';
import { useLanguage } from '../../Contexts/LanguageContext';
import { User, KeyRound, Calendar, Mail, Shield, Activity, Users, ShieldCheck } from 'lucide-react';

interface QuickLink {
  icon: ReactNode;
  title: string;
  description: string;
  to: string;
  color: string;
}

export function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { language } = useLanguage();

  const dateLocale = language === 'pt' ? 'pt-BR' : 'en-US';

  const quickLinks: QuickLink[] = [
    {
      icon: <User className="w-6 h-6" />,
      title: t('dashboard.viewProfile'),
      description: t('dashboard.manageInfo'),
      to: ROUTES.PROFILE,
      color: 'bg-brand-blue/10 text-brand-blue',
    },
    {
      icon: <KeyRound className="w-6 h-6" />,
      title: t('dashboard.changePassword'),
      description: t('dashboard.updatePassword'),
      to: ROUTES.CHANGE_PASSWORD,
      color: 'bg-brand-orange/10 text-brand-orange',
    },
  ];

  if (isAdmin) {
    quickLinks.push(
      {
        icon: <Users className="w-6 h-6" />,
        title: t('searchUsers.title'),
        description: t('searchUsers.description'),
        to: ROUTES.SEARCH_USERS,
        color: 'bg-brand-navy/10 text-brand-navy dark:bg-slate-700 dark:text-slate-100',
      },
      {
        icon: <ShieldCheck className="w-6 h-6" />,
        title: t('roles.title'),
        description: t('roles.description'),
        to: ROUTES.ROLES,
        color: 'bg-brand-gray/10 text-brand-gray dark:bg-slate-700 dark:text-slate-100',
      }
    );
  }

  const userStats = [
    {
      icon: <Mail className="w-5 h-5" />,
      label: t('dashboard.email'),
      value: user?.email || 'N/A',
    },
    {
      icon: <Calendar className="w-5 h-5" />,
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
      icon: <Shield className="w-5 h-5" />,
      label: t('dashboard.accountStatus'),
      value: user?.isAdmin ? `${t('dashboard.active')} · ${t('auth.admin')}` : t('dashboard.active'),
    },
    {
      icon: <Activity className="w-5 h-5" />,
      label: t('dashboard.userId'),
      value: user?.userId ? String(user.userId) : 'N/A',
    },
  ];

  const panelClass = 'bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800';

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Welcome Section */}
      <div className="bg-brand-navy rounded-2xl p-6 md:p-8 text-white shadow-lg">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">
          {t('dashboard.welcomeBack', { name: user?.name || user?.email })}
        </h1>
        <p className="text-blue-200 text-sm md:text-base">{t('dashboard.manageAccount')}</p>
      </div>

      {/* User Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {userStats.map((stat) => (
          <div key={stat.label} className={`${panelClass} p-5 shadow-sm hover:shadow-md transition-shadow`}>
            <div className="flex items-center gap-3 mb-3">
              <div className="text-gray-500 dark:text-slate-400">{stat.icon}</div>
              <span className="text-sm font-medium text-gray-600 dark:text-slate-400">{stat.label}</span>
            </div>
            <p className="text-base font-semibold text-brand-navy dark:text-slate-100 truncate">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div>
        <h2 className="text-xl md:text-2xl font-bold mb-4 text-brand-navy dark:text-white">
          {t('dashboard.quickActions')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quickLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`${panelClass} p-6 hover:shadow-lg hover:border-brand-blue transition-all group`}
            >
              <div
                className={`w-12 h-12 ${link.color} rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
              >
                {link.icon}
              </div>
              <h3 className="text-lg font-semibold mb-2 text-brand-navy dark:text-slate-100 group-hover:text-brand-blue transition-colors">
                {link.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-slate-400">{link.description}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Account Info */}
      <div className={`${panelClass} p-6 shadow-sm`}>
        <h2 className="text-xl font-bold mb-6 text-brand-navy dark:text-white">{t('dashboard.accountInfo')}</h2>
        <div className="space-y-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 border-b border-gray-200 dark:border-slate-800 gap-2">
            <span className="text-sm font-medium text-gray-600 dark:text-slate-400">{t('dashboard.fullName')}</span>
            <span className="font-semibold text-brand-navy dark:text-slate-100">
              {user?.name || t('dashboard.notSet')}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 border-b border-gray-200 dark:border-slate-800 gap-2">
            <span className="text-sm font-medium text-gray-600 dark:text-slate-400">{t('dashboard.emailAddress')}</span>
            <span className="font-semibold text-brand-navy dark:text-slate-100 break-all">{user?.email}</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 border-b border-gray-200 dark:border-slate-800 gap-2">
            <span className="text-sm font-medium text-gray-600 dark:text-slate-400">{t('dashboard.accountStatus')}</span>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 inline-flex items-center justify-center">
              {t('dashboard.active')}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 gap-2">
            <span className="text-sm font-medium text-gray-600 dark:text-slate-400">{t('dashboard.userId')}</span>
            <span className="font-mono text-sm font-semibold text-brand-navy dark:text-slate-100 break-all">
              {user?.userId ?? 'N/A'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
