import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Info, Mail, SearchX, User, UserCog } from 'lucide-react';
import { authService } from '../../Services/authService';
import type { RoleInfo, UserInfo } from '../../types/auth';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import { ActionButton, EMAIL_REGEX, PageSpinner, TextField } from '../../components/auth/FormControls';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { StateBlock } from '../../components/ui/StateBlock';
import { PageHeader } from '../../components/PageHeader';

interface ToggleProps {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

function Toggle({ label, hint, checked, disabled, onChange }: ToggleProps) {
  return (
    <label
      className={cn(
        'flex items-start justify-between gap-4 rounded-lg border border-border bg-card p-4 transition-colors',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-primary/50'
      )}
    >
      <span>
        <span className="block text-base font-semibold text-foreground">{label}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
          checked ? 'bg-primary' : 'bg-input'
        )}
      >
        <span
          className={cn(
            'inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform motion-reduce:transition-none',
            checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5'
          )}
        />
      </button>
    </label>
  );
}

export default function UserEditPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const { user: currentUser, refreshUser } = useAuth();
  const userId = Number(searchParams.get('userId'));

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [allRoles, setAllRoles] = useState<RoleInfo[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [roles, setRoles] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const isSelf = currentUser?.userId === userId;

  useEffect(() => {
    if (!Number.isInteger(userId) || userId <= 0) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all([authService.getUser(userId), authService.listRoles()])
      .then(([u, r]: [UserInfo, RoleInfo[]]) => {
        if (cancelled) return;
        setName(u.name);
        setEmail(u.email);
        setIsAdmin(u.isAdmin);
        setIsActive(u.isActive);
        setRoles(u.roles);
        setAllRoles(r);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setNotFound(true);
        toast.error(getApiErrorMessage(err, t));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, t]);

  const toggleRole = (slug: string) => {
    setRoles((prev) => (prev.includes(slug) ? prev.filter((r) => r !== slug) : [...prev, slug]));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found: { name?: string; email?: string } = {};
    if (!name.trim()) found.name = t('auth.nameRequired');
    if (!EMAIL_REGEX.test(email.trim())) found.email = t('auth.emailInvalid');
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const saved = await authService.updateUser(userId, {
        name: name.trim(),
        email: email.trim(),
        isAdmin,
        isActive,
        roles,
      });
      toast.success(t('userEdit.updatedSuccess', { name: saved.name }));
      if (isSelf) await refreshUser();
      navigate(ROUTES.SEARCH_USERS);
    } catch (err) {
      toast.error(t('userEdit.errorSaving', { message: getApiErrorMessage(err, t) }));
    } finally {
      setSaving(false);
    }
  };

  const backLink = (
    <Link
      to={ROUTES.SEARCH_USERS}
      className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-primary underline-offset-4 hover:underline"
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      {t('userEdit.backToUsers')}
    </Link>
  );

  if (loading) return <PageSpinner />;

  if (notFound) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {backLink}
        <Card>
          <StateBlock icon={<SearchX />} title={t('userEdit.notFound')} />
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        breadcrumb={backLink}
        title={t('userEdit.title')}
        description={t('userEdit.pageDescription')}
        icon={<UserCog />}
      />

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>{t('profile.accountInformation')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <TextField
                label={t('auth.name')}
                icon={<User className="h-5 w-5" />}
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
              />
              <TextField
                label={t('auth.email')}
                type="email"
                icon={<Mail className="h-5 w-5" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Toggle
                label={t('userEdit.isAdmin')}
                hint={t('userEdit.isAdminHint')}
                checked={isAdmin}
                disabled={isSelf}
                onChange={setIsAdmin}
              />
              <Toggle
                label={t('userEdit.isActive')}
                hint={t('userEdit.isActiveHint')}
                checked={isActive}
                disabled={isSelf}
                onChange={setIsActive}
              />
            </div>

            {isSelf && (
              <p className="flex items-start gap-2 rounded-lg border border-brand-gold/60 bg-brand-gold-soft p-4 text-sm font-medium text-brand-gold-ink dark:bg-brand-gold/10 dark:text-brand-gold">
                <Info className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
                {t('userEdit.selfWarning')}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <fieldset>
              <legend className="mb-3 font-display text-xl font-semibold text-foreground">
                {t('userEdit.roles')}
              </legend>
              {allRoles.length === 0 ? (
                <p className="text-base text-muted-foreground">{t('userEdit.noRoles')}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {allRoles.map((role) => {
                    const selected = roles.includes(role.slug);
                    return (
                      <button
                        key={role.roleId}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleRole(role.slug)}
                        className={cn(
                          'min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                          selected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-input bg-card text-foreground hover:border-primary hover:text-primary'
                        )}
                      >
                        {role.name}
                        <span
                          className={cn(
                            'ml-1.5 font-mono text-xs',
                            selected ? 'text-primary-foreground/85' : 'text-muted-foreground'
                          )}
                        >
                          {role.slug}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <ActionButton variant="secondary" onClick={() => navigate(ROUTES.SEARCH_USERS)} disabled={saving}>
            {t('common.cancel')}
          </ActionButton>
          <ActionButton type="submit" loading={saving} loadingText={t('common.loading')}>
            {t('common.save')}
          </ActionButton>
        </div>
      </form>
    </div>
  );
}
