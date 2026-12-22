import { useContext } from 'react';
import AlertsContext from '../Contexts/AlertsContext';

/** Custom hook to access the Alerts context. Throws if used outside AlertsProvider. */
export const useAlerts = () => {
  const context = useContext(AlertsContext);
  if (!context) throw new Error('useAlerts must be used within an AlertsProvider');
  return context;
};

export default useAlerts;
