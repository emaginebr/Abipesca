import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'outline' | 'ghost' | 'dark' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  full?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  loading?: boolean;
  loadingText?: string;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-conecta-verde-texto text-white border-conecta-verde-texto hover:bg-conecta-verde-escuro',
  outline: 'bg-transparent text-conecta-verde-texto border-conecta-verde-texto hover:bg-conecta-mint',
  ghost: 'bg-transparent text-conecta-marinho border-transparent hover:bg-conecta-marinho/5',
  dark: 'bg-conecta-marinho text-white border-conecta-marinho hover:bg-conecta-marinho-2',
  danger: 'bg-white text-conecta-danger border-conecta-marinho/5 hover:bg-conecta-danger/5',
};

/** Heights keep the 44px minimum touch target */
const SIZES: Record<Size, string> = {
  sm: 'min-h-[44px] px-4 text-[13px]',
  md: 'min-h-[48px] px-5 text-[15px]',
  lg: 'min-h-[56px] px-6 text-[17px]',
};

/** Pill button of the prototype (`Btn`) */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      full = false,
      icon,
      iconRight,
      loading = false,
      loadingText,
      disabled,
      className = '',
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] font-conecta-display font-semibold tracking-[-0.01em] transition duration-150 ease-conecta active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${full ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : icon}
      <span>{loading && loadingText ? loadingText : children}</span>
      {!loading ? iconRight : null}
    </button>
  ),
);
Button.displayName = 'Button';

export default Button;
