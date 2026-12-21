import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type StateTone = 'default' | 'error';

interface StateBlockProps {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  tone?: StateTone;
  className?: string;
}

/** Empty / error / loading block used inside list cards (design-spec §4.8). */
export function StateBlock({ icon, title, description, action, tone = 'default', className }: StateBlockProps) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center px-5 py-12 text-center', className)}
      role={tone === 'error' ? 'alert' : undefined}
    >
      <span
        className={cn(
          'mb-4 flex h-16 w-16 items-center justify-center rounded-full [&_svg]:h-8 [&_svg]:w-8',
          tone === 'error' ? 'bg-destructive/10 text-destructive' : 'bg-accent-soft text-primary'
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <p className="text-lg font-semibold text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-md text-base text-muted-foreground">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
