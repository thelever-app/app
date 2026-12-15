import type { GameStateDto } from '@thelever-app/protocol';
import { RadioGroup } from 'radix-ui';
import { type CSSProperties, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { FooterBack } from '../components/footer-back.tsx';
import { Icon } from '../components/icon.tsx';
import { AboutYou, DilemmaQuestion } from './about-you.tsx';
import { DilemmaText } from './dilemma-text.tsx';
import { AnswerSteps } from './answer-steps.tsx';
import styles from './predict-card.module.css';

type Dilemma = GameStateDto['dilemmas'][number];
type Player = GameStateDto['players'][number];

/** The predictions of a dilemma, as the player is making them. */
export interface Predictions {
  readonly votePredictions: readonly { readonly playerId: string; readonly vote: string }[];
}

interface PredictCardProps {
  readonly dilemma: Dilemma;
  /** None for the person in the gap, who predicts without voting, on this screen alone. */
  readonly vote: string | null;
  /** Said under the vote where it was given elsewhere: the vote of the day in a league. */
  readonly voteNote?: string | undefined;
  /** Said under the question, to who votes: whom of how many they predict in a sent game. */
  readonly note?: string | undefined;
  /** What it asks in place of «¿Qué crees que votó cada uno?». */
  readonly question?: string | undefined;
  /** The vote was given before this screen, so the dilemma shows here, over it. */
  readonly withDilemma?: boolean | undefined;
  readonly predictions: Predictions;
  /** The ones whose vote the player predicts, as the room says. */
  readonly playersToPredict: readonly string[];
  /** Everyone in the game, to name those to predict. */
  readonly players: readonly Player[];
  readonly personInTheGap: string | undefined;
  readonly isSending: boolean;
  readonly onChange: (predictions: Predictions) => void;
  /** Back to the vote; none for the person in the gap, who has none. */
  readonly onBack: (() => void) | undefined;
  /** What the way back is called where it does not lead to the vote. */
  readonly backLabel?: string | undefined;
  readonly onNext: () => void;
  /** What the way on says once every prediction is made; «Listo» in a room. */
  readonly nextLabel?: string | undefined;
}

/**
 * How many predictions are still to make: one per player to predict who is connected. Nobody has to
 * predict who is away, as the room counts it.
 */
export function missingPredictions(
  playersToPredict: readonly string[],
  predictions: Predictions,
  players: readonly Pick<Player, 'playerId' | 'connected'>[],
): number {
  const predicted = new Set(predictions.votePredictions.map(({ playerId }) => playerId));
  const away = new Set(
    players.filter(({ connected }) => !connected).map(({ playerId }) => playerId),
  );
  return playersToPredict.filter((playerId) => !predicted.has(playerId) && !away.has(playerId))
    .length;
}

/**
 * «¿Qué votó cada uno?»: the vote of each of the other players; for the person in the gap, «¿Qué
 * elegirá cada uno?», with the dilemma about them, since they have no vote to come from.
 */
export function PredictCard({
  dilemma,
  vote,
  voteNote,
  note,
  question,
  withDilemma,
  predictions,
  playersToPredict,
  players,
  personInTheGap,
  isSending,
  onChange,
  onBack,
  backLabel,
  onNext,
  nextLabel,
}: PredictCardProps) {
  const { t } = useTranslation();
  const headingId = useId();
  const voted = dilemma.options.find(({ optionId }) => optionId === vote);
  const votedColor = voted && optionColor(dilemma.options.length, dilemma.options.indexOf(voted));
  const missing = missingPredictions(playersToPredict, predictions, players);
  const toPredict = playersToPredict.flatMap((playerId) => {
    const player = players.find((candidate) => candidate.playerId === playerId);
    return player ? [player] : [];
  });

  const predictVote = (playerId: string, predicted: string) =>
    onChange({
      ...predictions,
      votePredictions: [
        ...predictions.votePredictions.filter((prediction) => prediction.playerId !== playerId),
        { playerId, vote: predicted },
      ],
    });

  return (
    <>
      <main className={styles.main} tabIndex={0}>
        <AnswerSteps current="prediction" withVote={vote !== null} />
        {voted ? (
          <div className={styles.given}>
            {withDilemma && <DilemmaQuestion dilemma={dilemma} personInTheGap={personInTheGap} />}
            <p className={styles.voted} style={{ '--option': votedColor } as CSSProperties}>
              <Icon name="checkCircle" size={18} />
              <span>
                {t('predict.voted')}
                <DilemmaText text={voted.text} personInTheGap={personInTheGap} />
                {t('predict.votedEnd')}
              </span>
            </p>
            {voteNote && <p className={styles.voteNote}>{voteNote}</p>}
          </div>
        ) : (
          <AboutYou
            dilemma={dilemma}
            personInTheGap={personInTheGap}
            text={t('aboutYou.nominal')}
          />
        )}
        <section className={styles.section} aria-labelledby={headingId}>
          <h1 id={headingId} className={styles.heading}>
            {voted ? (question ?? t('predict.voteQuestion')) : t('predict.aboutYouQuestion')}
          </h1>
          {voted && note && <p className={styles.note}>{note}</p>}
          <ul className={styles.players}>
            {toPredict.map((player) => (
              <VotePredictionCard
                key={player.playerId}
                player={player}
                dilemma={dilemma}
                personInTheGap={personInTheGap}
                predicted={
                  predictions.votePredictions.find(({ playerId }) => playerId === player.playerId)
                    ?.vote
                }
                onPredict={(predicted) => predictVote(player.playerId, predicted)}
              />
            ))}
          </ul>
        </section>
      </main>
      <footer className={styles.footer}>
        {onBack && <FooterBack label={backLabel ?? t('predict.back')} onClick={onBack} />}
        <button
          type="button"
          className={styles.next}
          disabled={missing > 0 || isSending}
          onClick={onNext}
        >
          {missing > 0
            ? t('predict.missing', { count: missing })
            : (nextLabel ?? t('predict.next'))}
        </button>
      </footer>
    </>
  );
}

/** The colour of an option by its position, as on the dilemma: a and b for two, 1 to 4 for more. */
function optionColor(count: number, index: number): string {
  return count === 2 ? `var(--color-option-${'ab'[index]})` : `var(--color-option-${index + 1})`;
}

interface VotePredictionCardProps {
  readonly player: Player;
  readonly dilemma: Dilemma;
  readonly personInTheGap: string | undefined;
  readonly predicted: string | undefined;
  readonly onPredict: (vote: string) => void;
}

function VotePredictionCard({
  player,
  dilemma,
  personInTheGap,
  predicted,
  onPredict,
}: VotePredictionCardProps) {
  const { t } = useTranslation();
  return (
    <li className={styles.player}>
      <p className={styles.playerName}>
        <Avatar avatar={player.avatar} size="xs" dimmed={!player.connected} />
        {player.nickname}
        {!player.connected && <span className={styles.optional}>{t('predict.optional')}</span>}
      </p>
      {!player.connected && <p className={styles.awayNote}>{t('predict.awayNote')}</p>}
      <RadioGroup.Root
        className={styles.options}
        data-count={dilemma.options.length}
        aria-label={t('predict.voteOf', { name: player.nickname })}
        value={predicted ?? ''}
        onValueChange={onPredict}
      >
        {dilemma.options.map((option) => (
          <RadioGroup.Item key={option.optionId} value={option.optionId} className={styles.option}>
            <DilemmaText text={option.text} personInTheGap={personInTheGap} />
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </li>
  );
}
