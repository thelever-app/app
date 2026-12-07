import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { percentOf } from '../i18n/format.ts';
import { Icon } from './icon.tsx';
import styles from './distribution-bars.module.css';

/** The colour of an option by its position: A and B for a pair, 1 to 4 for a list. */
export function optionColorOf(index: number, options: number): string {
  return options === 2 ? `var(--color-option-${'ab'[index]})` : `var(--color-option-${index + 1})`;
}

/** The share of each option, from 0 to 100, from how many chose each one. */
export function sharesOf(counts: readonly number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  return counts.map((count) => (total === 0 ? 0 : Math.round((count / total) * 100)));
}

/** The share of an option as a bar in its colour and, if the player predicted it, a mark there. */
export function DistributionBar({
  share,
  color,
  predicted,
}: {
  /** From 0 to 100. */
  readonly share: number;
  /** A colour of the design, as `optionColorOf` gives it. */
  readonly color: string;
  /** What the player predicted, from 0 to 100. */
  readonly predicted?: number | undefined;
}) {
  const style = { '--share': `${share}%`, '--option': color } as CSSProperties;
  const bar = (
    <span aria-hidden="true" className={styles.track}>
      <span className={styles.bar} style={style} />
    </span>
  );
  if (predicted === undefined) return bar;
  return (
    <span className={styles.marked}>
      {bar}
      <span
        aria-hidden="true"
        className={styles.mark}
        style={{ '--predicted': `${predicted}%` } as CSSProperties}
      />
    </span>
  );
}

/** An option of a distribution, as `DistributionBars` draws it. */
export interface DistributionOption {
  readonly optionId: string;
  /** Its text, with the nickname in the gap where there is one. */
  readonly text: ReactNode;
  readonly count: number;
  /** From 0 to 100. */
  readonly share: number;
  readonly color: string;
  /** What the player predicted, from 0 to 100: a mark on the bar, and «tú, 30 %» next to it. */
  readonly predicted?: number | undefined;
}

/**
 * The distribution of a dilemma: each option with its text, how many chose it and what share, what
 * the player predicted, and its bar in the colour of the option. `children` follow the last one.
 */
export function DistributionBars({
  options,
  heading = 'h2',
  children,
}: {
  readonly options: readonly DistributionOption[];
  /** The level of the text of each option, under the heading of its screen. */
  readonly heading?: 'h2' | 'h3';
  readonly children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const Heading = heading;
  return (
    <div className={styles.distribution}>
      {options.map((option) => (
        <section key={option.optionId} className={styles.option}>
          <div className={styles.head}>
            <Heading className={styles.text}>{option.text}</Heading>
            <span className={styles.figures}>
              <span className={styles.count}>
                {t('reveal.optionCount', {
                  count: option.count,
                  percent: percentOf(option.share, i18n.language),
                })}
              </span>
              {option.predicted !== undefined && (
                <span className={styles.predicted}>
                  {t('reveal.predictedShare', {
                    percent: percentOf(option.predicted, i18n.language),
                  })}
                </span>
              )}
            </span>
          </div>
          <DistributionBar share={option.share} color={option.color} predicted={option.predicted} />
        </section>
      ))}
      {children}
    </div>
  );
}

/** In place of the distribution, when too few voted to show it: why, and how many voted. */
export function FewVotes({
  voted,
  didNotVote,
}: {
  readonly voted: number;
  /** Those who could have voted and did not. */
  readonly didNotVote: number;
}) {
  const { t } = useTranslation();
  return (
    <div role="status" className={styles.fewVotes}>
      <Icon name="visibilityOff" size={24} />
      <div className={styles.fewVotesText}>
        <p className={styles.fewVotesTitle}>{t('reveal.fewVotesTitle')}</p>
        <p className={styles.fewVotesBody}>
          {voted === 0 ? t('reveal.fewVotesNobody') : t('reveal.fewVotesVoted', { count: voted })}
          {voted > 0 && didNotVote > 0 && <> {t('reveal.fewVotesDidNot', { count: didNotVote })}</>}
          . {t('reveal.fewVotesWhy')}
        </p>
      </div>
    </div>
  );
}
