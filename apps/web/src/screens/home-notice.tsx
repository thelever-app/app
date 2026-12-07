import type { ReactNode } from 'react';
import { Icon, type IconName } from '../components/icon.tsx';
import styles from './home-notice.module.css';

interface HomeNoticeProps {
  /** What the notice is about, as its landmark is named. */
  readonly label: string;
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
  /** Its way on, if it has one: a button or a link with the class `homeNoticeAction`. */
  readonly action?: ReactNode;
  readonly closeLabel: string;
  readonly onClose: () => void;
}

/** The class of the way on of a notice of the home: the secondary button. */
export const homeNoticeAction = styles.action;

/**
 * A notice at the end of the home, the only one it shows: its icon, title and text, its way on and
 * its button to close it, 44 px to touch.
 */
export function HomeNotice({
  label,
  icon,
  title,
  text,
  action,
  closeLabel,
  onClose,
}: HomeNoticeProps) {
  return (
    <aside className={styles.notice} aria-label={label}>
      <Icon name={icon} size={22} />
      <div className={styles.text}>
        <strong className={styles.title}>{title}</strong>
        <span>{text}</span>
        {action}
      </div>
      <button type="button" className={styles.close} aria-label={closeLabel} onClick={onClose}>
        <Icon name="close" size={20} />
      </button>
    </aside>
  );
}
