import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { consumeRedirect } from '../../components/layout/ProtectedRoute';
import { AuthShell } from './AuthShell';
import { EMAIL_PATTERN, authErrorMessage } from './authErrors';
import { MEMBERSHIP_URL } from '../../utils/externalLinks';

/** Login (prototype `ScreenLogin`, without the SSO button) */
export const LoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: { email?: string; password?: string } = {};
    if (!EMAIL_PATTERN.test(email.trim())) next.email = t('auth.invalidEmail');
    if (!password) next.password = t('auth.required');
    setErrors(next);
    if (next.email || next.password) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(consumeRedirect('/welcome'), { replace: true });
    } catch (err) {
      toast.error(authErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow={t('auth.eyebrow')}
      titleLead={t('auth.welcomeBackLead')}
      titleAccent={t('auth.welcomeBackAccent')}
      sub={t('auth.welcomeSub')}
      footer={
        <>
          {t('auth.noAccount')}{' '}
          <a
            href={MEMBERSHIP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center font-semibold text-conecta-verde-texto"
          >
            {t('auth.signup')}
            <span className="sr-only"> {t('auth.opensInNewTab')}</span>
          </a>
        </>
      }
    >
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
          error={errors.email}
        />
        <FormField
          label={t('auth.password')}
          Icon={Lock}
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder={t('auth.passwordPlaceholder')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <div className="-mt-1 flex justify-end">
          <Link
            to="/forgot-password"
            className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-conecta-verde-texto"
          >
            {t('auth.forgot')}
          </Link>
        </div>
        <Button type="submit" size="lg" full loading={submitting} loadingText={t('auth.signingIn')}>
          {t('auth.signin')}
        </Button>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
