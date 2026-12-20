import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/apiError';
import { AuthCard } from '../../components/auth/AuthCard';
import { ActionButton, EMAIL_REGEX, PageSpinner, TextField } from '../../components/auth/FormControls';

export function ForgotPasswordPage() {
  const { isAuthenticated, isLoading, forgotPassword } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  if (isLoading) return <PageSpinner />;

  if (isAuthenticated) {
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
      await forgotPassword(email.trim());
      setEmailSent(true);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  const backLink = (
    <Link
      to={ROUTES.LOGIN}
      className="inline-flex items-center gap-2 text-base font-medium text-primary underline-offset-4 hover:underline"
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      {t('forgotPassword.backToLogin')}
    </Link>
  );

  if (emailSent) {
    return (
      <AuthCard
        icon={<MailCheck className="w-7 h-7" />}
        title={t('forgotPassword.emailSentTitle')}
        description={t('forgotPassword.emailSentDescription')}
        footer={backLink}
      >
        <p className="break-all text-center text-base font-medium text-foreground">{email}</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={<Mail className="w-7 h-7" />}
      title={t('forgotPassword.title')}
      description={t('forgotPassword.description')}
      footer={backLink}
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
          autoFocus
        />
        <ActionButton
          type="submit"
          size="lg"
          className="w-full"
          loading={submitting}
          loadingText={t('forgotPassword.submitting')}
          disabled={!email}
        >
          {t('forgotPassword.submit')}
        </ActionButton>
      </form>
    </AuthCard>
  );
}
