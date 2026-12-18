import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Info, Mail, User, UserCog } from 'lucide-react';
import { authService } from '../../services/authService';
import type { RoleInfo, UserInfo } from '../../types/auth';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/apiError';
import { ActionButton, EMAIL_REGEX, PageSpinner, TextField } from '../../components/auth/FormControls';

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
      className={`flex items-start justify-between gap-4 rounded-lg border border-gray-200 dark:border-slate-800 p-4 ${
        disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-brand-blue/50'
      }`}
    >
      <span>
        <span className="block text-sm font-semibold text-brand-navy dark:text-slate-100">{label}</span>
        <span className="block text-xs text-gray-500 dark:text-slate-400">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 dark:focus:ring-offset-slate-900 ${
          checked ? 'bg-brand-blue' : 'bg-gray-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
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
      className="inline-flex items-center gap-2 text-sm text-brand-blue hover:underline font-medium"
    >
      <ArrowLeft className="w-4 h-4" />
      {t('userEdit.backToUsers')}
    </Link>
  );

  if (loading) return <PageSpinner />;

  if (notFound) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        {backLink}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-8 text-center text-gray-600 dark:text-slate-400">
          {t('userEdit.notFound')}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {backLink}

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-lg bg-brand-blue/10 flex items-center justify-center">
            <UserCog className="w-6 h-6 text-brand-blue" />
          </div>
          <h1 className="text-2xl font-bold text-brand-navy dark:text-white">{t('userEdit.title')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label={t('auth.name')}
              icon={<User className="h-4 w-4" />}
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
            />
            <TextField
              label={t('auth.email')}
              type="email"
              icon={<Mail className="h-4 w-4" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            <p className="flex items-start gap-2 rounded-lg bg-brand-orange/10 p-3 text-sm text-brand-orange">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
              {t('userEdit.selfWarning')}
            </p>
          )}

          <fieldset>
            <legend className="text-sm font-semibold text-brand-navy dark:text-slate-100 mb-3">
              {t('userEdit.roles')}
            </legend>
            {allRoles.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">{t('userEdit.noRoles')}</p>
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
                      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                        selected
                          ? 'border-brand-blue bg-brand-blue text-white'
                          : 'border-gray-300 text-gray-700 hover:border-brand-blue hover:text-brand-blue dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {role.name}
                      <span className={`ml-1.5 font-mono text-xs ${selected ? 'text-white/80' : 'text-gray-400'}`}>
                        {role.slug}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <div className="flex justify-end gap-2 border-t border-gray-200 dark:border-slate-800 pt-6">
            <ActionButton variant="secondary" onClick={() => navigate(ROUTES.SEARCH_USERS)} disabled={saving}>
              {t('common.cancel')}
            </ActionButton>
            <ActionButton type="submit" loading={saving} loadingText={t('common.loading')}>
              {t('common.save')}
            </ActionButton>
          </div>
        </form>
      </div>
    </div>
  );
}
