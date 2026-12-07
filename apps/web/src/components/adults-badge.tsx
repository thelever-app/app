import { useTranslation } from 'react-i18next';
import { Icon } from './icon.tsx';
import styles from './variant-badges.module.css';

/**
 * «+18»: what only adults play, as an ink badge with a flame, like the dark badges of a variant;
 * greyed out on an option the player cannot choose.
 */
export function AdultsBadge({ off = false }: { readonly off?: boolean }) {
  const { t } = useTranslation();
  return (
    <span
      className={styles.badge}
      data-tone="dark"
      data-off={off || undefined}
      data-testid="adults-badge"
    >
      <Icon name="localFireDepartment" size={15} />
      {t('badges.adults')}
    </span>
  );
}
