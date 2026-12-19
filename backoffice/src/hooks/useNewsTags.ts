import { useContext } from 'react';
import NewsTagsContext from '../Contexts/NewsTagsContext';

/** Custom hook to access the NewsTags context. Throws if used outside NewsTagsProvider. */
export const useNewsTags = () => {
  const context = useContext(NewsTagsContext);
  if (!context) throw new Error('useNewsTags must be used within a NewsTagsProvider');
  return context;
};

export default useNewsTags;
