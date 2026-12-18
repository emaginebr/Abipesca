import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/Button';
import { FormField } from '../../components/FormField';
import { AuthShell } from './AuthShell';
import { EMAIL_PATTERN, MIN_PASSWORD, authErrorMessage } from './authErrors';

interface Errors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

/** Create account (same layout as the login) */
export const RegisterPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = t('auth.required');
    if (!EMAIL_PATTERN.test(email.trim())) next.email = t('auth.invalidEmail');
    if (password.length < MIN_PASSWORD) next.password = t('auth.passwordMin', { min: MIN_PASSWORD });
    if (confirm !== password) next.confirm = t('auth.passwordMismatch');
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      toast.success(t('register.success'));
      navigate('/welcome', { replace: true });
    } catch (err) {
      toast.error(authErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow={t('register.eyebrow')}
      titleLead={t('register.titleLead')}
      titleAccent={t('register.titleAccent')}
      sub={t('register.sub')}
      backTo="/login"
      footer={
        <>
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="inline-flex min-h-[44px] items-center font-semibold text-conecta-verde-texto">
            {t('auth.signin')}
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-3.5">
        <FormField
          label={t('register.name')}
          Icon={User}
          name="name"
          autoComplete="name"
          placeholder={t('register.namePlaceholder')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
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
          name="new-password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <FormField
          label={t('register.confirmPassword')}
          Icon={Lock}
          type="password"
          name="confirm-password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" size="lg" full loading={submitting} loadingText={t('register.submitting')} className="mt-2">
          {t('register.submit')}
        </Button>
      </form>
    </AuthShell>
  );
};

export default RegisterPage;
