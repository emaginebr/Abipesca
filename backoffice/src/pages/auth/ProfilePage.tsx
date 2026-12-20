import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Calendar, Check, KeyRound, Mail, Pencil, Shield, Tag, User, UserCircle, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { useLanguage } from '../../Contexts/LanguageContext';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { ActionButton, inputClass } from '../../components/auth/FormControls';
import { buttonVariants } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { PageHeader } from '../../components/PageHeader';

function FieldLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="mb-1.5 flex items-center gap-2 text-sm font-medium text-muted-foreground [&_svg]:h-5 [&_svg]:w-5">
      <span aria-hidden="true">{icon}</span>
      {children}
    </div>
  );
}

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

  const valueClass = 'text-lg font-semibold text-foreground';

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t('profile.title')}
        description={t('profile.pageDescription')}
        icon={<UserCircle />}
      />

      <div className="space-y-6">
        {/* Identity */}
        <Card>
          <CardContent className="flex flex-col items-start gap-6 sm:flex-row">
            <div
              className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-full bg-brand-navy font-display text-3xl font-semibold text-white ring-2 ring-accent ring-offset-2 ring-offset-card"
              aria-hidden="true"
            >
              {(user.name || user.email).charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="mb-1 break-words font-display text-2xl font-semibold text-foreground">{user.name}</h2>
              <p className="mb-4 break-all text-base text-muted-foreground">{user.email}</p>
              <div className="flex flex-wrap gap-3">
                <Link to={ROUTES.CHANGE_PASSWORD} className={buttonVariants({ variant: 'primary' })}>
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                  {t('profile.changePassword')}
                </Link>
                {!editing && (
                  <ActionButton variant="secondary" onClick={startEdit}>
                    <Pencil className="h-5 w-5" aria-hidden="true" />
                    {t('profile.edit')}
                  </ActionButton>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Information */}
        <Card>
          <CardHeader>
            <CardTitle>{t('profile.accountInformation')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <FieldLabel icon={<User />}>{t('profile.fullName')}</FieldLabel>
                {editing ? (
                  <form onSubmit={handleSave} className="flex flex-col gap-3 sm:flex-row">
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
                        <Check className="h-5 w-5" aria-hidden="true" />
                        {t('common.save')}
                      </ActionButton>
                      <ActionButton variant="secondary" onClick={() => setEditing(false)} disabled={saving}>
                        <X className="h-5 w-5" aria-hidden="true" />
                        {t('common.cancel')}
                      </ActionButton>
                    </div>
                  </form>
                ) : (
                  <p className={valueClass}>{user.name || t('profile.notSet')}</p>
                )}
              </div>

              <div>
                <FieldLabel icon={<Mail />}>{t('profile.emailAddress')}</FieldLabel>
                <p className={cn(valueClass, 'break-all')}>{user.email}</p>
              </div>

              <div>
                <FieldLabel icon={<Shield />}>{t('profile.role')}</FieldLabel>
                <span
                  className={cn(
                    'badge-status text-sm',
                    user.isAdmin
                      ? 'bg-brand-gold-soft text-brand-gold-ink dark:bg-brand-gold/10 dark:text-brand-gold'
                      : 'bg-accent-soft text-primary'
                  )}
                >
                  {user.isAdmin ? t('auth.admin') : t('auth.user')}
                </span>
              </div>

              <div>
                <FieldLabel icon={<Shield />}>{t('profile.accountStatus')}</FieldLabel>
                <span className={cn('badge-status text-sm', user.isActive ? 'badge-published' : 'badge-draft')}>
                  <span className="badge-dot" aria-hidden="true" />
                  {user.isActive ? t('auth.active') : t('auth.inactive')}
                </span>
              </div>

              <div>
                <FieldLabel icon={<Calendar />}>{t('profile.memberSince')}</FieldLabel>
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
                <FieldLabel icon={<Tag />}>{t('profile.roles')}</FieldLabel>
                {user.roles.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {user.roles.map((role) => (
                      <span
                        key={role}
                        className="rounded-md bg-muted px-3 py-1 font-mono text-sm font-medium text-foreground"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-base text-muted-foreground">{t('profile.noRoles')}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
