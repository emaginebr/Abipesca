import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_NAMESPACE } from '../../i18n';
import { cn } from '../../lib/utils';
import { Button, type ButtonProps } from '../ui/Button';

export const inputClass =
  'w-full min-h-12 rounded-md border-[1.5px] border-input bg-card px-4 py-3 text-base text-foreground ' +
  'placeholder:text-muted-foreground/80 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/15 ' +
  'disabled:bg-muted disabled:text-muted-foreground transition-colors';

/** Native `<select>` styling derived from `inputClass` (chevron drawn by the browser, extra right padding). */
export const selectClass = cn(inputClass, 'pr-10 cursor-pointer');

export const labelClass = 'block text-base font-medium text-foreground mb-2';

export const hintClass = 'text-xs text-muted-foreground';

export const checkboxClass = 'h-5 w-5 rounded border-input text-primary accent-primary focus:ring-primary/30';

const errorInputClass = 'border-destructive focus:border-destructive focus:ring-destructive/15';

interface FieldMessageProps {
  id: string;
  error?: string | null;
  hint?: string;
}

function FieldMessage({ id, error, hint }: FieldMessageProps) {
  if (error) {
    return (
      <p id={id} className="flex items-center gap-1.5 text-xs font-medium text-destructive">
        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={id} className={hintClass}>
        {hint}
      </p>
    );
  }
  return null;
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | null;
  hint?: string;
  icon?: ReactNode;
}

/** Labeled text input with optional leading icon and inline error. */
export const TextField = forwardRef<HTMLInputElement, FieldProps>(
  ({ label, error, hint, icon, id, className, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const messageId = `${inputId}-message`;
    return (
      <div className="space-y-2">
        <label htmlFor={inputId} className="block text-base font-medium text-foreground">
          {label}
        </label>
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted-foreground [&_svg]:h-5 [&_svg]:w-5">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? messageId : undefined}
            className={cn(inputClass, icon && 'pl-11', error && errorInputClass, className)}
            {...props}
          />
        </div>
        <FieldMessage id={messageId} error={error} hint={hint} />
      </div>
    );
  }
);
TextField.displayName = 'TextField';

/** Password input with a show/hide toggle. */
export const PasswordField = forwardRef<HTMLInputElement, Omit<FieldProps, 'type'>>(
  ({ label, error, hint, icon, id, className, ...props }, ref) => {
    const { t } = useTranslation(ADMIN_NAMESPACE);
    const [visible, setVisible] = useState(false);
    const autoId = useId();
    const inputId = id ?? autoId;
    const messageId = `${inputId}-message`;
    return (
      <div className="space-y-2">
        <label htmlFor={inputId} className="block text-base font-medium text-foreground">
          {label}
        </label>
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted-foreground [&_svg]:h-5 [&_svg]:w-5">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            type={visible ? 'text' : 'password'}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? messageId : undefined}
            className={cn(inputClass, 'pr-12', icon && 'pl-11', error && errorInputClass, className)}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-primary"
            tabIndex={-1}
          >
            {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        <FieldMessage id={messageId} error={error} hint={hint} />
      </div>
    );
  }
);
PasswordField.displayName = 'PasswordField';

type ActionButtonProps = Omit<ButtonProps, 'variant'> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
};

/** Button with loading spinner (kept for existing callers; delegates to `ui/Button`). */
export function ActionButton({ variant = 'primary', ...props }: ActionButtonProps) {
  return <Button variant={variant} {...props} />;
}

/** Full-height centered spinner. */
export function PageSpinner() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-live="polite">
      <div className="animate-spin rounded-full h-12 w-12 border-[3px] border-accent-soft border-t-primary"></div>
    </div>
  );
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;
