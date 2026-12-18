import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { MailCheck, Mail } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { AuthShell } from './AuthShell';
import { EMAIL_PATTERN, authErrorMessage } from './authErrors';

/**
 * Forgot password: calls POST /auth/forgot-password. The e-mailed link points to the backoffice's
 * /backoffice/reset-password/{token} screen (no reset screen in the app).
 */
export const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setError(t('auth.invalidEmail'));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await forgotPassword(value);
      setSentTo(value);
    } catch (err) {
      toast.error(authErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow={t('forgot.eyebrow')}
      titleLead={t('forgot.titleLead')}
      titleAccent={t('forgot.titleAccent')}
      sub={t('forgot.sub')}
      backTo="/login"
    >
      {sentTo ? (
        <div role="status" className="rounded-conecta-lg bg-white p-5 shadow-conecta-1">
          <span aria-hidden="true" className="mb-3 flex size-11 items-center justify-center rounded-conecta-md bg-conecta-mint">
            <MailCheck className="size-5 text-conecta-verde-texto" />
          </span>
          <h2 className="m-0 text-[18px] font-bold tracking-conecta-title text-conecta-marinho">{t('forgot.sentTitle')}</h2>
          <p className="mb-0 mt-1.5 text-[14px] leading-relaxed text-conecta-cinza-texto">
            {t('forgot.sentBody', { email: sentTo })}
          </p>
          <Link
            to="/login"
            className="mt-4 inline-flex min-h-[44px] items-center text-[14px] font-semibold text-conecta-verde-texto"
          >
            {t('forgot.backToLogin')}
          </Link>
        </div>
      ) : (
        <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-3.5">
          <FormField
            label={t('auth.email')}
            Icon={Mail}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
          />
          <Button type="submit" size="lg" full loading={submitting} loadingText={t('forgot.submitting')} className="mt-2">
            {t('forgot.submit')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPasswordPage;
