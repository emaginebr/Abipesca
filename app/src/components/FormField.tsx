import { useId, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FormFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  Icon: LucideIcon;
  error?: string | null;
}

/**
 * White field of the prototype's login (label on top, icon + input). Password fields get the
 * show/hide button. Errors are tied to the input with aria-describedby.
 */
export const FormField = ({ label, Icon, error, type = 'text', className = '', ...rest }: FormFieldProps) => {
  const { t } = useTranslation();
  const id = useId();
  const errorId = `${id}-error`;
  const [reveal, setReveal] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className={className}>
      <div
        className={`rounded-conecta-card border bg-white px-4 pb-3 pt-2.5 transition-shadow duration-150 focus-within:shadow-conecta-focus ${
          error ? 'border-conecta-danger' : 'border-conecta-marinho/[0.06] focus-within:border-conecta-verde'
        }`}
      >
        <label
          htmlFor={id}
          className="block font-conecta-body text-[11px] font-medium uppercase tracking-[0.02em] text-conecta-cinza-texto"
        >
          {label}
        </label>
        <div className="mt-1 flex items-center gap-2.5">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-conecta-verde-texto" strokeWidth={1.8} />
          <input
            id={id}
            type={isPassword && reveal ? 'text' : type}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="min-h-[32px] w-full min-w-0 flex-1 border-0 bg-transparent p-0 font-conecta-body text-[15px] font-medium text-conecta-marinho outline-none placeholder:font-normal placeholder:text-conecta-cinza-60 focus-visible:outline-none"
            {...rest}
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setReveal((v) => !v)}
              aria-label={reveal ? t('auth.hidePassword') : t('auth.showPassword')}
              aria-pressed={reveal}
              className="conecta-hit -mr-1 flex size-8 items-center justify-center rounded-full text-conecta-cinza-texto hover:text-conecta-marinho"
            >
              {reveal ? <EyeOff aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
            </button>
          ) : null}
        </div>
      </div>
      {error ? (
        <p id={errorId} className="mb-0 ml-1 mt-1.5 text-[13px] font-medium text-conecta-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export default FormField;
