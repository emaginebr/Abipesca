import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Calendar, Check, KeyRound, Mail, Pencil, Shield, Tag, User, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { useLanguage } from '../../Contexts/LanguageContext';
import { ROUTES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/apiError';
import { ActionButton, inputClass } from '../../components/auth/FormControls';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { language } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const dateLocale = language === 'pt' ? 'pt-BR' : 'en-US';

  if (!user) return null;

  const startEdit = () => {
    setName(user.name);
    setEditing(true);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error(t('auth.nameRequired'));
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: trimmed });
      toast.success(t('profile.updatedSuccess'));
      setEditing(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
    } finally {
      setSaving(false);
    }
  };

  const cardClass = 'bg-white dark:bg-slate-900 rounded-xl p-8 border border-gray-200 dark:border-slate-800';
  const labelClass = 'flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-slate-400 mb-1';
  const valueClass = 'text-lg font-semibold text-brand-navy dark:text-slate-100';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className={cardClass}>
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-24 h-24 rounded-full bg-brand-navy flex items-center justify-center text-white text-4xl font-bold flex-shrink-0">
            {(user.name || user.email).charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-3xl font-bold text-brand-navy dark:text-white mb-1 break-words">{user.name}</h1>
            <p className="text-gray-600 dark:text-slate-400 mb-4 break-all">{user.email}</p>
            <div className="flex flex-wrap gap-3">
              <Link
                to={ROUTES.CHANGE_PASSWORD}
                className="inline-flex items-center gap-2 px-4 py-2 bg-brand-blue text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-semibold"
              >
                <KeyRound className="w-4 h-4" />
                {t('profile.changePassword')}
              </Link>
              {!editing && (
                <ActionButton variant="secondary" onClick={startEdit}>
                  <Pencil className="w-4 h-4" />
                  {t('profile.edit')}
                </ActionButton>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Account Information */}
      <div className={cardClass}>
        <h2 className="text-xl font-bold text-brand-navy dark:text-white mb-6">{t('profile.accountInformation')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <div className={labelClass}>
              <User className="w-4 h-4" />
              {t('profile.fullName')}
            </div>
            {editing ? (
              <form onSubmit={handleSave} className="flex flex-col sm:flex-row gap-2">
                <input
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  aria-label={t('profile.fullName')}
                  maxLength={200}
                />
                <div className="flex gap-2">
                  <ActionButton type="submit" loading={saving} loadingText={t('profile.saving')}>
                    <Check className="w-4 h-4" />
                    {t('common.save')}
                  </ActionButton>
                  <ActionButton variant="secondary" onClick={() => setEditing(false)} disabled={saving}>
                    <X className="w-4 h-4" />
                    {t('common.cancel')}
                  </ActionButton>
                </div>
              </form>
            ) : (
              <p className={valueClass}>{user.name || t('profile.notSet')}</p>
            )}
          </div>

          <div>
            <div className={labelClass}>
              <Mail className="w-4 h-4" />
              {t('profile.emailAddress')}
            </div>
            <p className={`${valueClass} break-all`}>{user.email}</p>
          </div>

          <div>
            <div className={labelClass}>
              <Shield className="w-4 h-4" />
              {t('profile.role')}
            </div>
            <span
              className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                user.isAdmin
                  ? 'bg-brand-orange/10 text-brand-orange'
                  : 'bg-brand-blue/10 text-brand-blue'
              }`}
            >
              {user.isAdmin ? t('auth.admin') : t('auth.user')}
            </span>
          </div>

          <div>
            <div className={labelClass}>
              <Shield className="w-4 h-4" />
              {t('profile.accountStatus')}
            </div>
            <span
              className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                user.isActive
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {user.isActive ? t('auth.active') : t('auth.inactive')}
            </span>
          </div>

          <div>
            <div className={labelClass}>
              <Calendar className="w-4 h-4" />
              {t('profile.memberSince')}
            </div>
            <p className={valueClass}>
              {user.createdAt
                ? new Date(user.createdAt).toLocaleDateString(dateLocale, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                : t('profile.notSet')}
            </p>
          </div>

          <div className="md:col-span-2">
            <div className={labelClass}>
              <Tag className="w-4 h-4" />
              {t('profile.roles')}
            </div>
            {user.roles.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {user.roles.map((role) => (
                  <span
                    key={role}
                    className="px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-brand-navy/5 text-brand-navy dark:bg-slate-800 dark:text-slate-200"
                  >
                    {role}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-slate-400">{t('profile.noRoles')}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
