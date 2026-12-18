import { createContext } from 'react';
import type { ReactNode } from 'react';
import { useAppUpdate } from '../hooks/useAppUpdate';
import type { AppUpdate } from '../hooks/useAppUpdate';

/** App update state (single SW registration) for the update notice and the profile screen */
const AppUpdateContext = createContext<AppUpdate | undefined>(undefined);

export const AppUpdateProvider = ({ children }: { children: ReactNode }) => {
  const value = useAppUpdate();
  return <AppUpdateContext.Provider value={value}>{children}</AppUpdateContext.Provider>;
};

export default AppUpdateContext;
