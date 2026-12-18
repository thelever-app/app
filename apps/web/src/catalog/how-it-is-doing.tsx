import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './catalog.module.css';

interface HowItIsDoingProps {
  readonly games: number;
  readonly answers: number;
  readonly likes: number;
  readonly topReactions: readonly { readonly reaction: string }[];
  /** Beside the title: the language the figures are of, where the creator chooses it. */
  readonly aside?: ReactNode | undefined;
  /** Below the figures: what they add up. */
  readonly note?: string | undefined;
}

/** «Cómo le va»: its games, answers and likes, the reactions it gets most, and what they add up. */
export function HowItIsDoing({
  games,
  answers,
  likes,
  topReactions,
  aside,
  note,
}: HowItIsDoingProps) {
  const { t, i18n } = useTranslation();
  const number = new Intl.NumberFormat(i18n.language);
  const figures = [
    { count: games, label: t('catalog.figures.games', { count: games }) },
    { count: answers, label: t('catalog.figures.answers', { count: answers }) },
    { count: likes, label: t('catalog.figures.likes', { count: likes }) },
  ];
  return (
    <section className={styles.doing} aria-labelledby="how-it-is-doing">
      <div className={styles.doingTop}>
        <h2 id="how-it-is-doing" className={styles.doingTitle}>
          {t('catalog.doing')}
        </h2>
        {aside}
      </div>
      <dl className={styles.figures}>
        {figures.map(({ count, label }) => (
          <div key={label} className={styles.figure}>
            <dt>{label}</dt>
            <dd>{number.format(count)}</dd>
          </div>
        ))}
      </dl>
      {topReactions.length > 0 && (
        <p className={styles.reactions}>
          <span className={styles.reactionsLabel}>{t('catalog.reactions')}</span>
          <span className={styles.emojis}>
            {topReactions.map(({ reaction }) => reaction).join(' ')}
          </span>
        </p>
      )}
      {note && <span className={styles.caption}>{note}</span>}
    </section>
  );
}
