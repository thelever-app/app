import {
  DistributionPredictionVO,
  type PredictedShare,
} from '@thelever-app/game/distribution-prediction';
import type { ReportReasonDto } from '@thelever-app/protocol';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GroupProgressSheet } from '../components/group-progress-sheet.tsx';
import { isAnonymous } from '../components/players.ts';
import { ProgressStrip } from '../components/progress-strip.tsx';
import { personInTheGapOf } from '../game/dilemma-text.tsx';
import { DistributionPredictCard } from '../game/distribution-predict-card.tsx';
import { GameMenu, type Shared } from '../game/game-menu.tsx';
import { inRoom, type PlayState } from '../game/play-state.ts';
import { Icon } from '../components/icon.tsx';
import { GameToast } from '../game/game-toast.tsx';
import { PredictCard, type Predictions } from '../game/predict-card.tsx';
import { ReportSheet } from '../game/report-sheet.tsx';
import type { AnswerDraft } from '../room/room-provider.tsx';
import { DilemmaCard } from './dilemma-card.tsx';
import styles from './screen.module.css';
import toast from './dilemma-screen.module.css';

interface DilemmaScreenProps {
  /** The game of a room or, without its time, its group nor its code, a sent game. */
  readonly game: PlayState;
  readonly onAnswer: (answer: AnswerDraft) => void;
  /** The player confirmed their answer with «Listo». */
  readonly onDone: () => void;
  /** Only for the host: opens «¿Revelar el dilema ya?». */
  readonly onRevealEarly?: (() => void) | undefined;
  /** Only for the host: restarts the game, once confirmed. */
  readonly onRestart?: (() => void) | undefined;
  /**
   * Where the dilemma can be reported; a daily dilemma in a league cannot. A promise, as in a sent
   * game, thanks once it is sent; whoever gave it says when it fails.
   */
  readonly onReport?:
    | ((dilemmaId: string, reason: ReportReasonDto, comment: string) => void | Promise<unknown>)
    | undefined;
  readonly onSkip?: ((dilemmaId: string) => void) | undefined;
  /** In a room; a sent game is never left. */
  readonly onLeave?: (() => void) | undefined;
  /** In a room: its QR. */
  readonly onShowQr?: (() => void) | undefined;
  /** In a sent game: shares its link. */
  readonly onShareLink?: (() => Promise<Shared>) | undefined;
  /** What the way on of the predictions says; «Listo» in a room. */
  readonly nextLabel?: string | undefined;
  /** In a sent game, before playing with the nickname: the device lets go of it. */
  readonly letGoOfNickname?:
    { readonly nickname: string; readonly onSelect: () => void } | undefined;
  /** In a sent game: the member will not play. */
  readonly onSitOut?: (() => void) | undefined;
  /** In a sent game, while the member changes the answers: back to where they had finished. */
  readonly onStopChanging?: (() => void) | undefined;
  /** In a sent game, only for its sender: manages it. */
  readonly onManage?: (() => void) | undefined;
  /** In a sent game: back to the home. */
  readonly onHome?: (() => void) | undefined;
  /** What the strip says in place of the position of the dilemma: the day of a league. */
  readonly label?: string | undefined;
  /** In a league: its own menu in place of that of a game. */
  readonly menu?: ReactNode;
  /** In a league: the vote of the day, given elsewhere, so the player only predicts. */
  readonly givenVote?: { readonly vote: string; readonly note?: string } | undefined;
  /** What is said of the privacy of the vote, where it is not that of a room. */
  readonly privacy?: string | undefined;
  /** Said under the question of the predictions: whom of how many, with «3 por dilema». */
  readonly predictNote?: string | undefined;
  /** What predicting asks in place of «¿Qué crees que votó cada uno?»: whom, when it is one or two. */
  readonly predictQuestion?: string | undefined;
  /** In a league: opens on the predictions, with the vote the answer of the game already has. */
  readonly atPredictions?: boolean | undefined;
  /** In a league, predicting with the vote given: the way back from the predictions. */
  readonly predictBack?: { readonly label: string; readonly onClick: () => void } | undefined;
}

const NO_PREDICTIONS: Predictions = { votePredictions: [] };

function samePredictions(a: Predictions, b: Predictions): boolean {
  const votesOf = ({ votePredictions }: Predictions) =>
    votePredictions
      .map(({ playerId, vote }) => `${playerId}:${vote}`)
      .sort()
      .join();
  return votesOf(a) === votesOf(b);
}

/**
 * The dilemma of the round: the vote and, on a step of their own, the predictions: of each vote in
 * a nominal room, of the distribution in an anonymous one. The vote goes to the room on
 * «Continuar», so it counts even if the time runs out while predicting. The vote predictions go
 * when the player leaves their step, with «Listo» or back to the vote, never with each tap; the
 * distribution prediction, each time the player lets go of a bar, so the one on the screen counts
 * if the time runs out; «Listo» says it is done. The person in the gap does not vote: they only
 * have the step of the predictions, with the menu and who has answered, as the vote has them.
 */
export function DilemmaScreen({
  game,
  onAnswer,
  onDone,
  onRevealEarly,
  onRestart,
  onReport,
  onSkip,
  onLeave,
  onShowQr,
  onShareLink,
  nextLabel,
  letGoOfNickname,
  onSitOut,
  onStopChanging,
  onManage,
  onHome,
  label,
  menu: ownMenu,
  givenVote,
  predictNote,
  predictQuestion,
  atPredictions,
  predictBack,
  privacy,
}: DilemmaScreenProps) {
  const { t } = useTranslation();
  const { position } = game.round;
  const dilemma = game.dilemmas[position]!;
  const { dilemmaId } = dilemma;
  const saved = game.answers.find((answer) => answer.dilemmaId === dilemmaId);
  const anonymous = isAnonymous(game);
  const person = personInTheGapOf(game, dilemma);
  const aboutYou = dilemma.personInTheGap === game.playerId;
  const total = game.dilemmas.length;

  const [step, setStep] = useState<'vote' | 'predict'>(
    aboutYou || givenVote || atPredictions ? 'predict' : 'vote',
  );
  const [vote, setVote] = useState(givenVote?.vote ?? saved?.vote ?? undefined);
  // What the predictions go with: the vote, or none for the person in the gap.
  const answerVote = aboutYou ? null : (vote ?? '');
  const backToTheVote = aboutYou || givenVote ? undefined : () => setStep('vote');
  const [predictions, setPredictions] = useState<Predictions>(saved ?? NO_PREDICTIONS);
  // Where the room starts it too: the even split, in the order the player sees the options.
  const [distribution, setDistribution] = useState<readonly PredictedShare[]>(
    () =>
      saved?.distributionPrediction ??
      DistributionPredictionVO.even(dilemma.options.map(({ optionId }) => optionId)).shares,
  );
  const [isSending, setIsSending] = useState(false);
  const [isGroupOpen, setIsGroupOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportedHere, setReportedHere] = useState<{ readonly offensive: boolean } | undefined>(
    undefined,
  );
  // Sent from here: reported in the menu at once, so it is not sent twice while on its way.
  const [reportSent, setReportSent] = useState(false);
  const reported =
    reportSent || reportedHere !== undefined || game.reports.some((r) => r.dilemmaId === dilemmaId);

  const confirm = (answer: AnswerDraft) => {
    onAnswer(answer);
    // The waiting screen comes with the state the room sends back; until then, no second send.
    setIsSending(true);
    onDone();
  };

  const room = inRoom(game) ? game : undefined;
  const menu = ownMenu ?? (
    <GameMenu
      code={room?.code}
      onShowQr={onShowQr}
      onShareLink={onShareLink}
      onRevealEarly={onRevealEarly}
      onRestart={onRestart}
      reported={reported}
      onShowGroup={room && (() => setIsGroupOpen(true))}
      onReport={onReport && (() => setIsReportOpen(true))}
      onLeave={onLeave}
      letGoOfNickname={letGoOfNickname}
      onSitOut={onSitOut}
      onStopChanging={onStopChanging}
      onManage={onManage}
      onHome={onHome}
    />
  );

  return (
    <div className={`${styles.screen} ${styles.fixed}`}>
      <ProgressStrip
        game={game}
        label={
          label ??
          t(aboutYou || step === 'vote' ? 'progressStrip.position' : 'progressStrip.predicting', {
            position: position + 1,
            total,
          })
        }
        menu={menu}
        showGroup
      />
      {step === 'vote' ? (
        <DilemmaCard
          dilemma={dilemma}
          personInTheGap={person}
          savedVote={vote}
          anonymous={anonymous}
          privacy={privacy}
          onContinue={(chosen) => {
            setVote(chosen);
            if (anonymous) {
              if (chosen !== saved?.vote) onAnswer({ dilemmaId, vote: chosen });
              setStep('predict');
              return;
            }
            // Nobody to predict, as for who joins late: the vote is the whole answer.
            if (game.playersToPredict.length === 0) {
              confirm({ dilemmaId, vote: chosen, votePredictions: [] });
              return;
            }
            if (chosen !== saved?.vote) {
              onAnswer({
                dilemmaId,
                vote: chosen,
                votePredictions: [...predictions.votePredictions],
              });
            }
            setStep('predict');
          }}
        />
      ) : anonymous ? (
        <DistributionPredictCard
          dilemma={dilemma}
          vote={answerVote}
          prediction={distribution}
          personInTheGap={person}
          isSending={isSending}
          onChange={setDistribution}
          onRelease={(released) => {
            setDistribution(released);
            onAnswer({ dilemmaId, vote: answerVote, distributionPrediction: [...released] });
          }}
          onBack={backToTheVote}
          nextLabel={nextLabel}
          onReady={() =>
            confirm({
              dilemmaId,
              vote: answerVote,
              distributionPrediction: [...distribution],
              ready: true,
            })
          }
        />
      ) : (
        <PredictCard
          dilemma={dilemma}
          vote={answerVote}
          voteNote={givenVote?.note}
          withDilemma={givenVote !== undefined}
          note={predictNote}
          question={predictQuestion}
          predictions={predictions}
          playersToPredict={game.playersToPredict}
          players={game.players}
          personInTheGap={person}
          isSending={isSending}
          onChange={setPredictions}
          backLabel={backToTheVote ? undefined : predictBack?.label}
          onBack={
            (backToTheVote ?? predictBack?.onClick) &&
            (() => {
              if (!backToTheVote) {
                predictBack?.onClick();
                return;
              }
              if (!samePredictions(predictions, saved ?? NO_PREDICTIONS)) {
                onAnswer({
                  dilemmaId,
                  vote: answerVote,
                  votePredictions: [...predictions.votePredictions],
                });
              }
              backToTheVote();
            })
          }
          nextLabel={nextLabel}
          onNext={() =>
            confirm({
              dilemmaId,
              vote: answerVote,
              votePredictions: [...predictions.votePredictions],
            })
          }
        />
      )}
      {room && <GroupProgressSheet game={room} open={isGroupOpen} onOpenChange={setIsGroupOpen} />}
      <ReportSheet
        target={{ kind: 'dilemma' }}
        open={isReportOpen}
        onOpenChange={setIsReportOpen}
        onSend={(reason, comment) => {
          const thank = () => setReportedHere({ offensive: reason === 'offensive' });
          setReportSent(true);
          const sent = onReport?.(dilemmaId, reason, comment);
          if (sent instanceof Promise) void sent.then(thank, () => setReportSent(false));
          else thank();
          setIsReportOpen(false);
        }}
      />
      {reportedHere && (
        <GameToast>
          <p className={toast.thanks}>
            <span className={toast.thanksIcon}>
              <Icon name="checkCircle" size={20} />
            </span>
            <span>
              <strong className={toast.signal}>{t('reportSent.thanks')}</strong>
            </span>
          </p>
          {reportedHere.offensive && (
            <p className={toast.skipRow}>
              <span className={toast.muted}>{t('reportSent.canSkip')}</span>
              <button
                type="button"
                className={toast.skip}
                onClick={() => {
                  onSkip?.(dilemmaId);
                  setReportedHere(undefined);
                }}
              >
                {t('reportSent.skip')}
              </button>
            </p>
          )}
        </GameToast>
      )}
    </div>
  );
}
