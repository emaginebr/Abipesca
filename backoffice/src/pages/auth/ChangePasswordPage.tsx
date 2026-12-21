import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CheckCircle, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/apiError';
import { ActionButton, MIN_PASSWORD_LENGTH, PasswordField } from '../../components/auth/FormControls';
import { Card, CardContent } from '../../components/ui/Card';
import { PageHeader } from '../../components/PageHeader';

interface ChangeErrors {
  current?: string;
  next?: string;
  confirm?: string;
}

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const { logout, changePassword } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<ChangeErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [changeSuccess, setChangeSuccess] = useState(false);

  useEffect(() => {
    if (!changeSuccess) return;
    const timer = window.setTimeout(() => {
      logout();
      navigate(ROUTES.LOGIN, { replace: true });
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [changeSuccess, logout, navigate]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found: ChangeErrors = {};
    if (!currentPassword) found.current = t('auth.passwordMin');
    if (newPassword.length < MIN_PASSWORD_LENGTH) found.next = t('auth.passwordMin');
    if (confirm !== newPassword) found.confirm = t('auth.passwordMismatch');
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setChangeSuccess(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  const tips = [t('changePassword.tip1'), t('changePassword.tip2'), t('changePassword.tip3'), t('changePassword.tip4'), t('changePassword.tip5')];

  if (changeSuccess) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardContent className="py-12 text-center" role="status">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent-soft">
              <CheckCircle className="h-8 w-8 text-primary" aria-hidden="true" />
            </div>
            <h1 className="mb-2 font-display text-2xl font-semibold text-foreground">{t('changePassword.successTitle')}</h1>
            <p className="text-base text-muted-foreground">{t('changePassword.successDescription')}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={t('changePassword.title')}
        description={t('changePassword.description')}
        icon={<KeyRound />}
      />

      <div className="space-y-6">
        <Card>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <PasswordField
                label={t('auth.currentPassword')}
                autoComplete="current-password"
                icon={<Lock className="h-5 w-5" />}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                error={errors.current}
                autoFocus
              />
              <PasswordField
                label={t('auth.newPassword')}
                autoComplete="new-password"
                placeholder={t('auth.passwordPlaceholder')}
                icon={<Lock className="h-5 w-5" />}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={errors.next}
              />
              <PasswordField
                label={t('auth.confirmPassword')}
                autoComplete="new-password"
                icon={<Lock className="h-5 w-5" />}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                error={errors.confirm}
              />
              <div className="flex justify-end pt-1">
                <ActionButton type="submit" loading={submitting} loadingText={t('changePassword.submitting')}>
                  {t('changePassword.submit')}
                </ActionButton>
              </div>
            </form>
          </CardContent>
        </Card>

        <section className="rounded-xl border border-primary/20 bg-accent-soft p-5 md:p-6">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold text-foreground">
            <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            {t('changePassword.securityTipsTitle')}
          </h2>
          <ul className="space-y-2 text-base text-foreground/90">
            {tips.map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <span className="mt-2.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" aria-hidden="true" />
                {tip}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
