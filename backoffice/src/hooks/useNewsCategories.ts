import { useContext } from 'react';
import NewsCategoriesContext from '../Contexts/NewsCategoriesContext';

/** Custom hook to access the NewsCategories context. Throws if used outside NewsCategoriesProvider. */
export const useNewsCategories = () => {
  const context = useContext(NewsCategoriesContext);
  if (!context) throw new Error('useNewsCategories must be used within a NewsCategoriesProvider');
  return context;
};

export default useNewsCategories;
