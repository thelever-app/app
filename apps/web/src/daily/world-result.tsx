import { useTranslation } from 'react-i18next';
import { DistributionBar, optionColorOf } from '../components/distribution-bars.tsx';
import { Icon } from '../components/icon.tsx';
import { percentOf } from '../i18n/format.ts';
import styles from './world-result.module.css';

/** An option of the world result: its text, in words, and the share of the world that chose it. */
export interface WorldOption {
  readonly optionId: string;
  readonly text: string;
  /** From 0 to 100. */
  readonly percentage: number;
}

interface WorldResultProps {
  readonly options: readonly WorldOption[];
  /** The option the device voted. */
  readonly vote: string;
  /** The share of the world the device predicted for each option, if it predicted. */
  readonly prediction: readonly { readonly optionId: string; readonly share: number }[] | null;
  /** The share of the world that voted as the device. */
  readonly percentage: number;
  /** What its prediction scored, out of 100, if it predicted. */
  readonly points: number | null;
  /** How many answered, and how often the result is updated. */
  readonly answers: string;
  /** What the test ids of its parts start with: `daily`, `world`. */
  readonly testIds: string;
}

/**
 * How the world voted a dilemma voted alone: the share that thought as the device, big, in yellow
 * on ink; each option with its share and what the device predicted, in the colours of the reveal;
 * how many answered, and the points of the prediction, as in an anonymous room.
 */
export function WorldResult({
  options,
  vote,
  prediction,
  percentage,
  points,
  answers,
  testIds,
}: WorldResultProps) {
  const { t, i18n } = useTranslation();
  const predictedOf = (optionId: string) =>
    prediction?.find((predicted) => predicted.optionId === optionId)?.share;
  return (
    <>
      <div className={styles.same} data-testid={`${testIds}-same`}>
        <span className={styles.samePercent}>
          {t('world.percent', { percent: percentOf(percentage, i18n.language) })}
        </span>
        <span className={styles.sameLine}>{t('world.thoughtLike')}</span>
      </div>
      <div className={styles.world} data-testid={`${testIds}-bars`}>
        {options.map(({ optionId, text, percentage: share }, index) => {
          const predicted = predictedOf(optionId);
          return (
            <div key={optionId} className={styles.option} data-yours={optionId === vote}>
              <div className={styles.head}>
                <span className={styles.text}>
                  {optionId === vote ? t('world.yours', { option: text }) : text}
                </span>
                <span className={styles.figures}>
                  <span className={styles.percent} data-testid={`${testIds}-percentage`}>
                    {percentOf(share, i18n.language)}
                  </span>
                  {predicted !== undefined && (
                    <span className={styles.predicted}>
                      {t('reveal.predictedShare', {
                        percent: percentOf(predicted, i18n.language),
                      })}
                    </span>
                  )}
                </span>
              </div>
              <DistributionBar
                share={share}
                color={optionColorOf(index, options.length)}
                predicted={predicted}
              />
            </div>
          );
        })}
        <p className={styles.answers} data-testid={`${testIds}-answers`}>
          {answers}
        </p>
      </div>
      {points !== null && (
        <div
          className={styles.yourPrediction}
          data-testid={`${testIds}-prediction-points`}
          data-points={points}
        >
          <span className={styles.yourPredictionText}>
            <span className={styles.yourPredictionTitle}>{t('reveal.yourPrediction')}</span>
            <span className={styles.yourPredictionHint}>{t('reveal.yourPredictionHint')}</span>
          </span>
          <span className={styles.yourPoints}>{t('ranking.points', { count: points })}</span>
        </div>
      )}
    </>
  );
}

/** In place of the world result while it has too few answers: how many there are of how many. */
export function FewWorldAnswers({
  answers,
  needed,
  testId,
}: {
  readonly answers: number;
  readonly needed: number;
  readonly testId?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.few} data-testid={testId}>
      <Icon name="hourglass" size={24} />
      <span className={styles.fewText}>
        <span className={styles.fewTitle}>{t('world.fewTitle')}</span>
        <span className={styles.fewBody}>{t('world.fewBody', { count: answers, needed })}</span>
      </span>
    </div>
  );
}
