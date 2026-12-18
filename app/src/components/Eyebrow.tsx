import type { ReactNode } from 'react';

/** Small uppercase label above titles (prototype `Eyebrow`) */
export const Eyebrow = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <p
    className={`m-0 font-conecta-display text-[12px] font-semibold uppercase tracking-conecta-eyebrow text-conecta-verde-texto ${className}`}
  >
    {children}
  </p>
);

export default Eyebrow;
