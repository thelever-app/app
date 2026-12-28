import type { GameStateDto } from '@thelever-app/protocol';
import { RadioGroup } from 'radix-ui';
import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import { AnswerSteps } from '../game/answer-steps.tsx';
import { CATEGORY_ICONS } from '../game/category-icon.ts';
import { DilemmaText } from '../game/dilemma-text.tsx';
import styles from './dilemma-card.module.css';

interface DilemmaCardProps {
  readonly dilemma: GameStateDto['dilemmas'][number];
  /** The nickname that takes the gap «alguien del grupo», if the dilemma has it. */
  readonly personInTheGap?: string | undefined;
  /** The vote the room has recorded for this dilemma, if any. */
  readonly savedVote: string | undefined;
  /** An anonymous room never shows the vote, not even in the reveal. */
  readonly anonymous: boolean;
  /** What is said of the privacy of the vote, where it is not that of a room. */
  readonly privacy?: string | undefined;
  readonly onContinue: (vote: string) => void;
  /** Below the way on, where the dilemma is not that of a room: «Compartir el dilema». */
  readonly below?: ReactNode;
}

/**
 * The dilemma of the round, the first step of the answer: its category, its text, its options and
 * the way on to the predictions, of each vote in a nominal room and of the distribution in an
 * anonymous one. Its choice starts from the saved vote; there is no going back to a past round.
 */
export function DilemmaCard({
  dilemma,
  personInTheGap,
  savedVote,
  anonymous,
  privacy,
  onContinue,
  below,
}: DilemmaCardProps) {
  const { t } = useTranslation();
  const textId = useId();
  const [chosen, setChosen] = useState(savedVote);

  return (
    <>
      <main className={styles.main} tabIndex={0}>
        <AnswerSteps current="vote" withVote />
        <p className={styles.category}>
          <span className={styles.categoryIcon}>
            <Icon name={CATEGORY_ICONS[dilemma.category]} size={16} />
          </span>
          {t(`categories.${dilemma.category}`)}
        </p>
        <h1 id={textId} className={styles.text}>
          <DilemmaText text={dilemma.text} personInTheGap={personInTheGap} />
        </h1>
        <RadioGroup.Root
          className={styles.options}
          data-layout={dilemma.options.length === 2 ? 'pair' : 'list'}
          aria-labelledby={textId}
          value={chosen ?? ''}
          onValueChange={setChosen}
        >
          {dilemma.options.map((option) => (
            <RadioGroup.Item
              key={option.optionId}
              value={option.optionId}
              className={styles.option}
            >
              <DilemmaText text={option.text} personInTheGap={personInTheGap} />
              <RadioGroup.Indicator className={styles.check}>
                <Icon name="checkCircle" size={20} />
              </RadioGroup.Indicator>
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        <p className={styles.privacy}>
          {privacy ?? (anonymous ? t('dilemma.privacyAnonymous') : t('dilemma.privacy'))}
        </p>
      </main>
      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.continue}
          disabled={chosen === undefined}
          onClick={() => {
            if (chosen !== undefined) onContinue(chosen);
          }}
        >
          {chosen === undefined ? t('dilemma.choose') : t('dilemma.continue')}
        </button>
        {below}
      </footer>
    </>
  );
}
