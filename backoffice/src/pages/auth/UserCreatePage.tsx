import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Lock, Mail, User, UserPlus } from 'lucide-react';
import { ApiError, authService } from '../../Services/authService';
import type { RoleInfo } from '../../types/auth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { cn } from '../../lib/utils';
import { getApiErrorMessage } from '../../lib/apiError';
import {
  ActionButton,
  EMAIL_REGEX,
  MIN_PASSWORD_LENGTH,
  PageSpinner,
  PasswordField,
  TextField,
} from '../../components/auth/FormControls';
import { Toggle } from '../../components/auth/Toggle';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { PageHeader } from '../../components/PageHeader';

interface CreateErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

/** Admin-only screen to create a user account (spec 016 — replaces self-signup). */
export default function UserCreatePage() {
  const navigate = useNavigate();
  const { t } = useTranslation(ADMIN_NAMESPACE);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allRoles, setAllRoles] = useState<RoleInfo[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [roles, setRoles] = useState<string[]>([]);
  const [errors, setErrors] = useState<CreateErrors>({});

  useEffect(() => {
    let cancelled = false;
    authService
      .listRoles()
      .then((r) => {
        if (!cancelled) setAllRoles(r);
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(getApiErrorMessage(err, t));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [t]);

  const toggleRole = (slug: string) => {
    setRoles((prev) => (prev.includes(slug) ? prev.filter((r) => r !== slug) : [...prev, slug]));
  };

  const validate = (): CreateErrors => {
    const found: CreateErrors = {};
    if (!name.trim()) found.name = t('auth.nameRequired');
    if (!EMAIL_REGEX.test(email.trim())) found.email = t('auth.emailInvalid');
    if (password.length < MIN_PASSWORD_LENGTH) found.password = t('auth.passwordMin');
    if (confirm !== password) found.confirm = t('auth.passwordMismatch');
    return found;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const created = await authService.createUser({
        name: name.trim(),
        email: email.trim(),
        password,
        isAdmin,
        isActive,
        roles,
      });
      toast.success(t('userCreate.createdSuccess', { name: created.name }));
      navigate(ROUTES.SEARCH_USERS);
    } catch (err) {
      const message = getApiErrorMessage(err, t);
      // 409: e-mail already in use — point at the field as well.
      if (err instanceof ApiError && err.status === 409) setErrors({ email: message });
      toast.error(t('userCreate.errorSaving', { message }));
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

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        breadcrumb={backLink}
        title={t('userCreate.title')}
        description={t('userCreate.pageDescription')}
        icon={<UserPlus />}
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
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                required
              />
              <TextField
                label={t('auth.email')}
                type="email"
                icon={<Mail className="h-5 w-5" />}
                placeholder={t('auth.emailPlaceholder')}
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <PasswordField
                label={t('auth.password')}
                icon={<Lock className="h-5 w-5" />}
                placeholder={t('auth.passwordPlaceholder')}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                hint={errors.password ? undefined : t('userCreate.passwordHint')}
                required
              />
              <PasswordField
                label={t('auth.confirmPassword')}
                icon={<Lock className="h-5 w-5" />}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                error={errors.confirm}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Toggle
                label={t('userEdit.isAdmin')}
                hint={t('userEdit.isAdminHint')}
                checked={isAdmin}
                onChange={setIsAdmin}
              />
              <Toggle
                label={t('userEdit.isActive')}
                hint={t('userEdit.isActiveHint')}
                checked={isActive}
                onChange={setIsActive}
              />
            </div>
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
          <ActionButton type="submit" loading={saving} loadingText={t('userCreate.submitting')}>
            {t('userCreate.submit')}
          </ActionButton>
        </div>
      </form>
    </div>
  );
}
