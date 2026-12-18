import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../ui/Card';

interface AuthCardProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  showLogo?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

/** Centered card shell shared by the public auth pages. */
export function AuthCard({ title, description, icon, showLogo = false, children, footer }: AuthCardProps) {
  return (
    <div className="min-h-[80vh] flex items-center justify-center py-8">
      <div className="w-full max-w-md">
        <Card className="p-8 dark:bg-slate-900 dark:border-slate-800">
          <CardHeader className="mb-8">
            {showLogo && (
              <div className="flex justify-center mb-4">
                <img src="/backoffice/abipesca-logo.png" alt="Abipesca" className="h-16 w-auto" />
              </div>
            )}
            {icon && (
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
                {icon}
              </div>
            )}
            <CardTitle className="dark:text-slate-100">{title}</CardTitle>
            {description && <CardDescription className="dark:text-slate-400">{description}</CardDescription>}
          </CardHeader>
          <CardContent>{children}</CardContent>
          {footer && <CardFooter className="flex-col space-y-3 dark:text-slate-300">{footer}</CardFooter>}
        </Card>
      </div>
    </div>
  );
}
