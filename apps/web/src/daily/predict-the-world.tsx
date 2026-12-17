import type { PredictedShare } from '@thelever-app/game/distribution-prediction';
import { useTranslation } from 'react-i18next';
import { DistributionPredictCard } from '../game/distribution-predict-card.tsx';

interface PredictTheWorldProps {
  readonly dilemma: {
    readonly dilemmaId: string;
    readonly text: string;
    readonly options: readonly { readonly optionId: string; readonly text: string }[];
    readonly category: Parameters<typeof DistributionPredictCard>[0]['dilemma']['category'];
  };
  readonly vote: string;
  readonly prediction: readonly PredictedShare[];
  /** Who the gap of the dilemma names, in words, where no group plays it. */
  readonly personInTheGap?: string | undefined;
  readonly isSending: boolean;
  readonly onChange: (prediction: readonly PredictedShare[]) => void;
  readonly onBack: () => void;
  readonly onReady: () => void;
  readonly nextLabel: string;
}

/**
 * Voting alone, «¿Cómo crees que se repartirá el mundo?»: the share of the world that will choose
 * each option, as the group in an anonymous room, in steps of 5 % that always add up to 100.
 */
export function PredictTheWorld({
  dilemma,
  vote,
  prediction,
  personInTheGap,
  isSending,
  onChange,
  onBack,
  onReady,
  nextLabel,
}: PredictTheWorldProps) {
  const { t } = useTranslation();
  return (
    <DistributionPredictCard
      dilemma={{ ...dilemma, options: [...dilemma.options], personInTheGap: null, private: false }}
      vote={vote}
      prediction={prediction}
      personInTheGap={personInTheGap}
      isSending={isSending}
      onChange={onChange}
      onRelease={onChange}
      onBack={onBack}
      onReady={onReady}
      nextLabel={nextLabel}
      texts={{ question: t('world.question'), hint: t('world.hint') }}
    />
  );
}
