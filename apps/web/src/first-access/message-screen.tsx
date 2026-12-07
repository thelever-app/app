import type { ReactNode } from 'react';
import { Icon, type IconName } from '../components/icon.tsx';
import screen from '../screens/screen.module.css';
import styles from './first-access.module.css';

interface MessageScreenProps {
  readonly icon: IconName;
  /** In place of the icon: an illustration from edge to edge of the screen. */
  readonly illustration?: ReactNode;
  readonly title: string;
  /** What it means for the person. */
  readonly text: string;
  /** `alert` where the person stops, `status` where they wait or are told something. */
  readonly role?: 'alert' | 'status' | undefined;
  /** The way on, a link or a note, below the text. */
  readonly children?: ReactNode;
}

/**
 * A screen that says where the person stands, in the middle of it: its icon in a circle, or an
 * illustration, its title, what it means and the way on. The stops of the first access, the cookies and the data
 * deleted use it.
 */
export function MessageScreen({
  icon,
  illustration,
  title,
  text,
  role,
  children,
}: MessageScreenProps) {
  return (
    <div className={screen.screen}>
      <main className={styles.message} role={role}>
        {illustration ?? (
          <span className={styles.messageIcon}>
            <Icon name={icon} size={30} />
          </span>
        )}
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.muted}>{text}</p>
        {children}
      </main>
    </div>
  );
}
