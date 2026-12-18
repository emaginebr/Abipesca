import { useContext } from 'react';
import NewsContext from '../Contexts/NewsContext';

/** Custom hook to access the News context. Throws if used outside NewsProvider. */
export const useNews = () => {
  const context = useContext(NewsContext);
  if (!context) throw new Error('useNews must be used within a NewsProvider');
  return context;
};

export default useNews;
