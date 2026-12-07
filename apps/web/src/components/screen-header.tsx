import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from './icon.tsx';
import styles from './screen-header.module.css';

interface ScreenHeaderProps {
  /** Where the way back leads: an address of the app, or what pressing it does. */
  readonly back: string | (() => void);
  /** The accessible name of the way back: «Volver», «Volver al inicio»… */
  readonly backLabel: string;
  /** ← on a screen; × only closes a wizard or what lies over a screen. */
  readonly icon?: 'arrowBack' | 'close';
  /** The name of the screen, as its main heading, next to the way back. */
  readonly title?: string | undefined;
  /** The title on a row of its own below the way back, for a long one: «Escribe el código de la sala». */
  readonly titleBelow?: boolean;
  /** What the screen offers at the right end of its header. */
  readonly end?: ReactNode;
}

/** The header of a screen outside the game: the way back and, if it has one, the name of the screen. */
export function ScreenHeader({
  back,
  backLabel,
  icon = 'arrowBack',
  title,
  titleBelow = false,
  end,
}: ScreenHeaderProps) {
  const glyph = <Icon name={icon} />;
  return (
    <header className={styles.header} data-title-below={titleBelow || undefined}>
      {typeof back === 'string' ? (
        <Link className={styles.back} to={back} aria-label={backLabel}>
          {glyph}
        </Link>
      ) : (
        <button type="button" className={styles.back} aria-label={backLabel} onClick={back}>
          {glyph}
        </button>
      )}
      {title !== undefined && <h1 className={styles.title}>{title}</h1>}
      {end !== undefined && <div className={styles.end}>{end}</div>}
    </header>
  );
}
