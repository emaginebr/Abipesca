import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
  className?: string;
}

/** Standard page heading: icon tile + H1 + description on the left, actions on the right. */
export function PageHeader({ title, description, icon, actions, breadcrumb, className }: PageHeaderProps) {
  return (
    <header className={cn('mb-6 border-b border-border pb-6', className)}>
      {breadcrumb && <div className="mb-3 text-sm text-muted-foreground">{breadcrumb}</div>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {icon && (
            <span
              className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-primary sm:flex [&_svg]:h-6 [&_svg]:w-6"
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="break-words font-display text-2xl font-semibold text-foreground md:text-3xl">
              {title}
            </h1>
            {description && (
              <p className="mt-1 max-w-2xl text-base text-muted-foreground md:text-lg">{description}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-3 sm:shrink-0">{actions}</div>}
      </div>
    </header>
  );
}
