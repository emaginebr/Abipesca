import { useTranslation } from 'react-i18next';
import { LOGO_COLOR, LOGO_NEGATIVE, asset } from '../utils/assets';

/** ABIPESCA logo (color on light backgrounds, negative on green) */
export const Logo = ({ negative = false, className = '' }: { negative?: boolean; className?: string }) => {
  const { t } = useTranslation();
  return (
    <img
      src={asset(negative ? LOGO_NEGATIVE : LOGO_COLOR)}
      alt={t('app.logoAlt')}
      className={`block w-auto select-none ${className}`}
      draggable={false}
    />
  );
};

export default Logo;
