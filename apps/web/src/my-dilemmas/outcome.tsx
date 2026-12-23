import type { ReactNode } from 'react';
import styles from './my-dilemmas.module.css';

interface OutcomeProps {
  /** La Palanca, from edge to edge of the screen, and what the drawing shows. */
  readonly illustration: string;
  readonly illustrationText: string;
  /** Where the dilemma stands now. */
  readonly badge?: string | undefined;
  readonly title: string;
  readonly text: string;
  /** What follows the text, as the reasons of a decision. */
  readonly children?: ReactNode;
  /** The ways on, at the bottom. */
  readonly actions: ReactNode;
}

/** What came of something the player asked for a dilemma, on a screen or a sheet of its own. */
export function Outcome({
  illustration,
  illustrationText,
  badge,
  title,
  text,
  children,
  actions,
}: OutcomeProps) {
  return (
    <>
      <main className={styles.outcome}>
        <img
          className={styles.outcomeImage}
          src={illustration}
          alt={illustrationText}
          width={360}
          height={170}
        />
        {badge && <span className={styles.outcomeBadge}>{badge}</span>}
        <h1 className={styles.outcomeTitle}>{title}</h1>
        <p className={styles.outcomeText}>{text}</p>
        {children}
      </main>
      <footer className={styles.footer}>{actions}</footer>
    </>
  );
}
