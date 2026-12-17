import type { LeagueDto } from '@thelever-app/protocol';
import {
  DistributionPredictionVO,
  type PredictedShare,
} from '@thelever-app/game/distribution-prediction';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GameHeader } from '../components/game-header.tsx';
import { Icon } from '../components/icon.tsx';
import { InlineAlert } from '../components/screen-note.tsx';
import { DistributionPredictCard } from '../game/distribution-predict-card.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import screen from '../screens/screen.module.css';
import styles from './league-world-prediction.module.css';

type Today = LeagueDto['today'][number];

/**
 * After answering a daily dilemma in a league, the prediction of the world, optional: «Ahora no»
 * leaves it; «Sumar a la clasificación» adds its world points to the world ranking.
 */
export function LeagueWorldPrediction({
  league,
  today,
  vote,
  menu,
  onDone,
}: {
  readonly league: LeagueDto;
  readonly today: Today;
  /** The option the member voted, in the language of the reading. */
  readonly vote: string;
  readonly menu: ReactNode;
  readonly onDone: () => void;
}) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const { reading } = today;
  const [prediction, setPrediction] = useState<readonly PredictedShare[]>(
    () => DistributionPredictionVO.even(reading.options.map(({ optionId }) => optionId)).shares,
  );
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const send = () => {
    setSending(true);
    setFailed(false);
    api
      .predictTheWorld({
        day: today.day,
        ambience: today.ambience,
        worldPrediction: [...prediction],
      })
      .then(onDone, () => {
        setFailed(true);
        setSending(false);
      });
  };

  return (
    <div className={`${screen.screen} ${screen.fixed}`} data-testid="league-world-prediction">
      <GameHeader label={t('league.play.label', { name: league.name })} menu={menu} />
      {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
      <DistributionPredictCard
        dilemma={{
          dilemmaId: today.dilemma.dilemmaId,
          text: reading.text,
          options: [...reading.options],
          category: reading.category,
          personInTheGap: null,
          private: false,
        }}
        vote={vote}
        prediction={prediction}
        personInTheGap={undefined}
        isSending={sending}
        onChange={setPrediction}
        onRelease={setPrediction}
        onBack={undefined}
        onReady={send}
        nextLabel={t('worldRanking.add')}
        texts={{ question: t('world.question'), hint: t('world.hint') }}
        intro={
          <>
            <p className={styles.answered}>
              <Icon name="checkCircle" size={18} />
              {t('worldRanking.answered')}
            </p>
            <section aria-label={t('worldRanking.title')} className={styles.card}>
              <p className={styles.cardTitle}>
                <Icon name="publicFilled" size={26} />
                {t('worldRanking.title')}
              </p>
              <p className={styles.cardText}>{t('worldRanking.offer')}</p>
            </section>
          </>
        }
        skip={{ label: t('worldRanking.notNow'), onClick: onDone }}
      />
    </div>
  );
}
