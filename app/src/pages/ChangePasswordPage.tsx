import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ChevronLeft, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/Button';
import { Eyebrow } from '../components/Eyebrow';
import { FormField } from '../components/FormField';
import { MIN_PASSWORD, authErrorMessage } from './auth/authErrors';

interface Errors {
  current?: string;
  next?: string;
  confirm?: string;
}

/** Change own password (POST /auth/change-password) */
export const ChangePasswordPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { changePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found: Errors = {};
    if (!current) found.current = t('auth.required');
    if (next.length < MIN_PASSWORD) found.next = t('auth.passwordMin', { min: MIN_PASSWORD });
    if (confirm !== next) found.confirm = t('auth.passwordMismatch');
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await changePassword({ currentPassword: current, newPassword: next });
      toast.success(t('changePassword.success'));
      navigate('/profile', { replace: true });
    } catch (err) {
      toast.error(authErrorMessage(err, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="px-4 pt-[max(16px,env(safe-area-inset-top))]">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          aria-label={t('auth.back')}
          className="flex size-11 items-center justify-center rounded-full border border-conecta-marinho/10 bg-white text-conecta-marinho hover:bg-conecta-bege"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
      </header>
      <main className="flex flex-1 flex-col px-[22px] pb-[calc(24px+env(safe-area-inset-bottom))] pt-5">
        <Eyebrow>{t('changePassword.eyebrow')}</Eyebrow>
        <h1 className="mb-0 mt-2 text-[30px] font-bold leading-[1.1] tracking-conecta-display text-conecta-marinho">
          {t('changePassword.title')}
        </h1>
        <div aria-hidden="true" className="mt-3 h-1 w-12 rounded-full bg-conecta-amarelo" />

        <form noValidate onSubmit={(e) => void onSubmit(e)} className="mt-6 flex flex-col gap-3.5">
          <FormField
            label={t('changePassword.current')}
            Icon={Lock}
            type="password"
            name="current-password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            error={errors.current}
          />
          <FormField
            label={t('changePassword.next')}
            Icon={Lock}
            type="password"
            name="new-password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            error={errors.next}
          />
          <FormField
            label={t('changePassword.confirm')}
            Icon={Lock}
            type="password"
            name="confirm-password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={errors.confirm}
          />
          <Button type="submit" size="lg" full loading={submitting} loadingText={t('changePassword.submitting')} className="mt-2">
            {t('changePassword.submit')}
          </Button>
        </form>
      </main>
    </div>
  );
};

export default ChangePasswordPage;
