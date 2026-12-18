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

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg p-8 border border-gray-200 dark:border-slate-800">
        {!changeSuccess ? (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-brand-orange/10 rounded-lg flex items-center justify-center">
                <KeyRound className="w-6 h-6 text-brand-orange" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-brand-navy dark:text-white">{t('changePassword.title')}</h1>
                <p className="text-gray-600 dark:text-slate-400">{t('changePassword.description')}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mb-8" noValidate>
              <PasswordField
                label={t('auth.currentPassword')}
                autoComplete="current-password"
                icon={<Lock className="h-4 w-4" />}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                error={errors.current}
                autoFocus
              />
              <PasswordField
                label={t('auth.newPassword')}
                autoComplete="new-password"
                placeholder={t('auth.passwordPlaceholder')}
                icon={<Lock className="h-4 w-4" />}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                error={errors.next}
              />
              <PasswordField
                label={t('auth.confirmPassword')}
                autoComplete="new-password"
                icon={<Lock className="h-4 w-4" />}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                error={errors.confirm}
              />
              <div className="flex justify-end">
                <ActionButton type="submit" loading={submitting} loadingText={t('changePassword.submitting')}>
                  {t('changePassword.submit')}
                </ActionButton>
              </div>
            </form>

            <div className="rounded-lg border border-brand-blue/20 bg-brand-blue/5 p-5 dark:border-brand-blue/30 dark:bg-brand-blue/10">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-brand-navy dark:text-white mb-3">
                <ShieldCheck className="w-4 h-4 text-brand-blue" />
                {t('changePassword.securityTipsTitle')}
              </h2>
              <ul className="space-y-1.5 text-sm text-gray-700 dark:text-slate-300">
                {tips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-blue flex-shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-brand-navy dark:text-white mb-2">{t('changePassword.successTitle')}</h2>
            <p className="text-gray-600 dark:text-slate-400">{t('changePassword.successDescription')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
