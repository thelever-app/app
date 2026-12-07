import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import mascotWaiting from '../assets/brand/mascot-waiting.svg';
import screen from '../screens/screen.module.css';
import { Icon } from './icon.tsx';
import styles from './status-screen.module.css';

interface StatusScreenProps {
  /** Above it: the strip of the game, or a `ScreenHeader`. */
  readonly header: ReactNode;
  /** A sign above the title, as the name of the game. */
  readonly eyebrow?: string | undefined;
  readonly title: string;
  /** La Palanca on the right of the title: waiting, unless another image says otherwise. */
  readonly mascot?: { readonly src: string; readonly alt: string } | undefined;
  /** Below the title: what happens next. */
  readonly text?: string | undefined;
  /** «Cambiar mi respuesta»: back to what the player answered, while they still can. */
  readonly change?: { readonly label: string; readonly onClick: () => void } | undefined;
  /** What follows the title: who is still missing (a `PeopleSection` or a `PlayerList`), a summary. */
  readonly children?: ReactNode;
  /** The actions, fixed at the bottom; buttons composed from `styles/buttons.module.css`. */
  readonly footer?: ReactNode;
}

/**
 * A screen of where the player stands, as «Esperando a los demás», «Has terminado» or «Has
 * respondido»: its title next to La Palanca, what happens next, who is still missing, and the
 * actions at the bottom, which stay put while the rest scrolls.
 */
export function StatusScreen({
  header,
  eyebrow,
  title,
  mascot,
  text,
  change,
  children,
  footer,
}: StatusScreenProps) {
  const { t } = useTranslation();
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      {header}
      <main className={styles.main} tabIndex={0}>
        <div className={styles.intro}>
          {eyebrow !== undefined && <p className={styles.eyebrow}>{eyebrow}</p>}
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{title}</h1>
            <span className={styles.mascot}>
              <img
                src={mascot?.src ?? mascotWaiting}
                alt={mascot?.alt ?? t('waiting.mascotWaiting')}
                width={72}
                height={72}
              />
            </span>
          </div>
          {text !== undefined && <p className={styles.text}>{text}</p>}
          {change && (
            <button type="button" className={styles.change} onClick={change.onClick}>
              <Icon name="edit" size={18} />
              {change.label}
            </button>
          )}
        </div>
        {children}
      </main>
      {footer !== undefined && <footer className={styles.footer}>{footer}</footer>}
    </div>
  );
}
