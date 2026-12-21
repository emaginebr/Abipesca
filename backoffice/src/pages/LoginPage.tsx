import { useState, type FormEvent } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../i18n';
import { ROUTES } from '../lib/constants';
import { getApiErrorMessage } from '../lib/apiError';
import { AuthCard } from '../components/auth/AuthCard';
import { ActionButton, EMAIL_REGEX, PageSpinner, PasswordField, TextField } from '../components/auth/FormControls';

export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, login } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  if (isLoading) return <PageSpinner />;

  if (isAuthenticated && !submitting) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!EMAIL_REGEX.test(email.trim())) {
      setEmailError(t('auth.emailInvalid'));
      return;
    }
    setEmailError(null);
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      toast.success(t('login.successMessage'));
      const redirectTo = sessionStorage.getItem('redirectAfterLogin');
      if (redirectTo) {
        sessionStorage.removeItem('redirectAfterLogin');
        navigate(redirectTo, { replace: true });
      } else {
        navigate(ROUTES.DASHBOARD, { replace: true });
      }
    } catch (err) {
      // Generic server message ("Email ou senha inválidos.") shown as-is.
      toast.error(getApiErrorMessage(err, t, 'login.errorFallback'));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      showLogo
      title={t('login.title')}
      description={t('login.description')}
      footer={
        <>
          <Link to={ROUTES.FORGOT_PASSWORD} className="text-base font-medium text-primary underline-offset-4 hover:underline">
            {t('login.forgotPassword')}
          </Link>
          <div className="text-base text-muted-foreground">
            {t('login.noAccount')}{' '}
            <Link to={ROUTES.REGISTER} className="font-medium text-primary underline-offset-4 hover:underline">
              {t('login.signUp')}
            </Link>
          </div>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <TextField
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          placeholder={t('auth.emailPlaceholder')}
          icon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError}
          required
          autoFocus
        />
        <PasswordField
          label={t('auth.password')}
          autoComplete="current-password"
          icon={<Lock className="h-4 w-4" />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <ActionButton
          type="submit"
          size="lg"
          className="w-full"
          loading={submitting}
          loadingText={t('login.submitting')}
          disabled={!email || !password}
        >
          {t('login.submit')}
        </ActionButton>
      </form>
    </AuthCard>
  );
}
