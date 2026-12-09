import type { GameStateDto } from '@thelever-app/protocol';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { CATEGORY_ICONS } from './category-icon.ts';
import { DilemmaText } from './dilemma-text.tsx';
import styles from './about-you.module.css';

interface AboutYouProps {
  readonly dilemma: GameStateDto['dilemmas'][number];
  /** The nickname of the player, who takes the gap. */
  readonly personInTheGap: string | undefined;
  /** What they are asked instead of a vote, which tells nominal from anonymous rooms. */
  readonly text: string;
}

/**
 * «Va sobre ti»: the person in the gap does not vote the dilemma about them, so they read it here,
 * with its category as the vote shows it, on the only screen they have, before predicting what the
 * group will do with them.
 */
export function AboutYou({ dilemma, personInTheGap, text }: AboutYouProps) {
  const { t } = useTranslation();
  const titleId = useId();
  return (
    <div className={styles.about}>
      <section className={styles.card} aria-labelledby={titleId}>
        <div className={styles.head}>
          <Icon name="personPin" size={26} />
          <p id={titleId} className={styles.title}>
            {t('aboutYou.title')}
          </p>
        </div>
        <p className={styles.text}>{text}</p>
      </section>
      <DilemmaQuestion dilemma={dilemma} personInTheGap={personInTheGap} />
    </div>
  );
}

interface DilemmaQuestionProps {
  readonly dilemma: GameStateDto['dilemmas'][number];
  readonly personInTheGap: string | undefined;
}

/**
 * The dilemma with its category, as the vote shows it, for a screen that skips the vote: that of
 * the person in the gap, and the prediction of whoever voted it already.
 */
export function DilemmaQuestion({ dilemma, personInTheGap }: DilemmaQuestionProps) {
  const { t } = useTranslation();
  return (
    <>
      <p className={styles.category}>
        <span className={styles.categoryIcon}>
          <Icon name={CATEGORY_ICONS[dilemma.category]} size={16} />
        </span>
        {t(`categories.${dilemma.category}`)}
      </p>
      <p className={styles.dilemma} data-testid="dilemma-text">
        <DilemmaText text={dilemma.text} personInTheGap={personInTheGap} />
      </p>
    </>
  );
}
