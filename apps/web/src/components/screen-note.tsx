import type { ReactNode } from 'react';
import { Icon } from './icon.tsx';
import styles from './screen-note.module.css';

/** A line in place of what a screen cannot show: loading, empty, or failed with `role="alert"`. */
export function ScreenNote({
  role,
  children,
}: {
  readonly role?: 'status' | 'alert' | undefined;
  readonly children: ReactNode;
}) {
  return (
    <p className={styles.note} role={role}>
      {children}
    </p>
  );
}

/** What went wrong or stops the player, inside a screen: an ink box with the block icon; `<strong>` reads in yellow. */
export function InlineAlert({
  role = 'alert',
  children,
}: {
  /** `status` for what the player chose, as declining; `alert` for what failed. */
  readonly role?: 'status' | 'alert';
  readonly children: ReactNode;
}) {
  return (
    <p className={styles.alert} role={role}>
      <Icon name="block" size={20} />
      <span>{children}</span>
    </p>
  );
}
