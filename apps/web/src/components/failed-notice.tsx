import { useTranslation } from 'react-i18next';
import { Icon } from './icon.tsx';
import styles from './notice-bar.module.css';

interface FailedNoticeProps {
  /** What did not go through; by default, that something failed and can be tried again. */
  readonly text?: string;
  readonly onDismiss: () => void;
}

/** Over the screen when the server did not take what the player did: what failed, and a way to close it. */
export function FailedNotice({ text, onDismiss }: FailedNoticeProps) {
  const { t } = useTranslation();
  return (
    <div role="alert" className={`${styles.bar} ${styles.signal}`}>
      <Icon name="error" />
      <span className={styles.text}>{text ?? t('roomErrors.unknown')}</span>
      <button
        type="button"
        className={styles.dismiss}
        aria-label={t('notices.dismiss')}
        onClick={onDismiss}
      >
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
