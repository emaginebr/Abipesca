import { useState, type FormEvent } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ADMIN_NAMESPACE } from '../../i18n';
import { ROUTES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/apiError';
import { AuthCard } from '../../components/auth/AuthCard';
import {
  ActionButton,
  EMAIL_REGEX,
  MIN_PASSWORD_LENGTH,
  PageSpinner,
  PasswordField,
  TextField,
} from '../../components/auth/FormControls';

interface RegisterErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, register } = useAuth();
  const { t } = useTranslation(ADMIN_NAMESPACE);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) return <PageSpinner />;

  if (isAuthenticated && !submitting) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  const validate = (): RegisterErrors => {
    const next: RegisterErrors = {};
    if (!name.trim()) next.name = t('auth.nameRequired');
    if (!EMAIL_REGEX.test(email.trim())) next.email = t('auth.emailInvalid');
    if (password.length < MIN_PASSWORD_LENGTH) next.password = t('auth.passwordMin');
    if (confirm !== password) next.confirm = t('auth.passwordMismatch');
    return next;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      toast.success(t('register.successMessage'));
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, t));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      showLogo
      title={t('register.title')}
      description={t('register.description')}
      footer={
        <div className="text-base text-muted-foreground">
          {t('register.alreadyHaveAccount')}{' '}
          <Link to={ROUTES.LOGIN} className="font-medium text-primary underline-offset-4 hover:underline">
            {t('register.signIn')}
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <TextField
          label={t('auth.name')}
          autoComplete="name"
          placeholder={t('auth.namePlaceholder')}
          icon={<User className="h-4 w-4" />}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          autoFocus
        />
        <TextField
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          placeholder={t('auth.emailPlaceholder')}
          icon={<Mail className="h-4 w-4" />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <PasswordField
          label={t('auth.password')}
          autoComplete="new-password"
          placeholder={t('auth.passwordPlaceholder')}
          icon={<Lock className="h-4 w-4" />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <PasswordField
          label={t('auth.confirmPassword')}
          autoComplete="new-password"
          icon={<Lock className="h-4 w-4" />}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <ActionButton type="submit" size="lg" className="w-full" loading={submitting} loadingText={t('register.submitting')}>
          {t('register.submit')}
        </ActionButton>
      </form>
    </AuthCard>
  );
}
