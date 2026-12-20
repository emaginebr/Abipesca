import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle, KeyRound, Lock } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/apiError';
import { AuthCard } from '../../components/auth/AuthCard';
import { ActionButton, MIN_PASSWORD_LENGTH, PageSpinner, PasswordField } from '../../components/auth/FormControls';

/**
 * Reset password page. The backend e-mails `FrontendUrl + "/reset-password/{token}"`,
 * which resolves to the route `/reset-password/:token` under basename `/backoffice`.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { token } = useParams<{ token: string }>();
  const { isAuthenticated, isLoading, resetPassword } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  useEffect(() => {
    if (!resetSuccess) return;
    const timer = window.setTimeout(() => navigate(ROUTES.LOGIN, { replace: true }), 3000);
    return () => window.clearTimeout(timer);
  }, [resetSuccess, navigate]);

  if (isLoading) return <PageSpinner />;

  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  if (!token) {
    return (
      <AuthCard
        icon={<AlertTriangle className="w-7 h-7" />}
        title={t('resetPassword.title')}
        description={t('resetPassword.missingToken')}
        footer={
          <Link to={ROUTES.FORGOT_PASSWORD} className="text-base font-medium text-primary underline-offset-4 hover:underline">
            {t('resetPassword.requestNewLink')}
          </Link>
        }
      >
        {null}
      </AuthCard>
    );
  }

  if (resetSuccess) {
    return (
      <AuthCard
        icon={<CheckCircle className="w-7 h-7" />}
        title={t('resetPassword.successTitle')}
        description={t('resetPassword.successDescription')}
      >
        {null}
      </AuthCard>
    );
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const pErr = password.length < MIN_PASSWORD_LENGTH ? t('auth.passwordMin') : null;
    const cErr = confirm !== password ? t('auth.passwordMismatch') : null;
    setPasswordError(pErr);
    setConfirmError(cErr);
    if (pErr || cErr) return;

    setSubmitting(true);
    try {
      await resetPassword({ token, newPassword: password });
      setResetSuccess(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      icon={<KeyRound className="w-7 h-7" />}
      title={t('resetPassword.title')}
      description={t('resetPassword.description')}
      footer={
        <Link to={ROUTES.LOGIN} className="text-base font-medium text-primary underline-offset-4 hover:underline">
          {t('forgotPassword.backToLogin')}
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <PasswordField
          label={t('auth.newPassword')}
          autoComplete="new-password"
          placeholder={t('auth.passwordPlaceholder')}
          icon={<Lock className="h-4 w-4" />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
          autoFocus
        />
        <PasswordField
          label={t('auth.confirmPassword')}
          autoComplete="new-password"
          icon={<Lock className="h-4 w-4" />}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={confirmError}
        />
        <ActionButton type="submit" size="lg" className="w-full" loading={submitting} loadingText={t('resetPassword.submitting')}>
          {t('resetPassword.submit')}
        </ActionButton>
      </form>
    </AuthCard>
  );
}
