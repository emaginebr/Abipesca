import { cn } from '@/lib/utils';

interface BrandShapesProps {
  className?: string;
}

/** Decorative organic shapes taken from the ABIPESCA logo. Always hidden from assistive tech. */
export function BrandShapes({ className }: BrandShapesProps) {
  return (
    <svg
      viewBox="0 0 240 160"
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none select-none', className)}
    >
      <path d="M8 70 C 40 18, 150 4, 232 22 C 200 60, 120 82, 8 70 Z" fill="#00A996" />
      <path d="M40 104 C 110 80, 190 76, 232 64 C 214 120, 130 150, 40 104 Z" fill="#FFC20E" />
    </svg>
  );
}
