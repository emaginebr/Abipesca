import { useContext } from 'react';
import NewsArticlesContext from '../Contexts/NewsArticlesContext';

/** Custom hook to access the NewsArticles context. Throws if used outside NewsArticlesProvider. */
export const useNewsArticles = () => {
  const context = useContext(NewsArticlesContext);
  if (!context) throw new Error('useNewsArticles must be used within a NewsArticlesProvider');
  return context;
};

export default useNewsArticles;
