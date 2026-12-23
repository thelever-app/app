import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './catalog.module.css';

interface HowItIsDoingProps {
  /** Its heading: «Cómo le va», or «Estadísticas» of a private dilemma, which has no likes. */
  readonly title?: string;
  readonly games: number;
  readonly answers: number;
  /** Only of a dilemma in the catalog: a private one gets none. */
  readonly likes?: number | undefined;
  readonly topReactions: readonly { readonly reaction: string }[];
  /** Beside the title: the language the figures are of, where the creator chooses it. */
  readonly aside?: ReactNode | undefined;
  /** Above the figures: how far its exploration is. */
  readonly progress?: ReactNode;
  /** In place of the figures and the reactions, when that language has none to show and why. */
  readonly insteadOfFigures?: ReactNode;
  /** Below the reactions: how its votes split. */
  readonly children?: ReactNode;
  /** At the end: what the figures add up. */
  readonly note?: string | undefined;
}

/** «Cómo le va»: its games, answers and likes, the reactions it gets most, and what they add up. */
export function HowItIsDoing({
  title,
  games,
  answers,
  likes,
  topReactions,
  aside,
  progress,
  insteadOfFigures,
  children,
  note,
}: HowItIsDoingProps) {
  const { t, i18n } = useTranslation();
  const number = new Intl.NumberFormat(i18n.language);
  const figures = [
    { count: games, label: t('catalog.figures.games', { count: games }) },
    { count: answers, label: t('catalog.figures.answers', { count: answers }) },
    ...(likes === undefined
      ? []
      : [{ count: likes, label: t('catalog.figures.likes', { count: likes }) }]),
  ];
  return (
    <section className={styles.doing} aria-labelledby="how-it-is-doing">
      <div className={styles.doingTop}>
        <h2 id="how-it-is-doing" className={styles.doingTitle}>
          {title ?? t('catalog.doing')}
        </h2>
        {aside}
      </div>
      {progress}
      {insteadOfFigures ?? (
        <dl className={styles.figures} data-count={figures.length}>
          {figures.map(({ count, label }) => (
            <div key={label} className={styles.figure}>
              <dt>{label}</dt>
              <dd>{number.format(count)}</dd>
            </div>
          ))}
        </dl>
      )}
      {!insteadOfFigures && topReactions.length > 0 && (
        <p className={styles.reactions}>
          <span className={styles.reactionsLabel}>{t('catalog.reactions')}</span>
          <span className={styles.emojis}>
            {topReactions.map(({ reaction }) => reaction).join(' ')}
          </span>
        </p>
      )}
      {children}
      {note && <span className={styles.caption}>{note}</span>}
    </section>
  );
}
