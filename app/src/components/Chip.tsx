import type { ReactNode } from 'react';

interface ChipProps {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  /** aria-pressed for toggle chips (filters) */
  pressed?: boolean;
  className?: string;
}

/** Pill chip of the prototype (`Chip`); 44px tall for touch */
export const Chip = ({ children, active = false, onClick, pressed, className = '' }: ChipProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={pressed}
    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 font-conecta-body text-[14px] font-medium transition-colors duration-150 ${
      active
        ? 'border-conecta-verde-texto bg-conecta-verde-texto text-white'
        : 'border-conecta-marinho/10 bg-conecta-marinho/[0.04] text-conecta-marinho hover:bg-conecta-marinho/[0.08]'
    } ${className}`}
  >
    {children}
  </button>
);

export default Chip;
