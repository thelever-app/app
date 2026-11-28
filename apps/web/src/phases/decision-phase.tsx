import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { deviceLanguage } from '../i18n/i18n.ts';
import {
  hasAnswered,
  isAnonymous,
  pendingCountOf,
  selfAnswered,
  selfSkipped,
} from '../components/players.ts';
import { RevealEarlyDialog } from '../game/reveal-early-dialog.tsx';
import { useGame } from '../room/room-provider.tsx';
import { DilemmaScreen } from '../screens/dilemma-screen.tsx';
import { WaitingScreen } from '../screens/waiting-screen.tsx';
import { HOME_PATH } from '../home-path.ts';

/**
 * The decision of a round: its dilemma, or waiting for the others once the player answered it or
 * skipped it; the host may reveal it early from either.
 */
export function DecisionPhase({ onShowQr }: { readonly onShowQr: () => void }) {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const { game, rejection, answerDilemma, send } = useGame();
  const [isChanging, setIsChanging] = useState(false);
  const [isRevealOpen, setIsRevealOpen] = useState(false);

  // The screen waits for the room to confirm an answer; each answer it rejects starts the dilemma
  // of the round again, from what the room has.
  const [seenRejection, setSeenRejection] = useState(rejection);
  const [rejectedAnswers, setRejectedAnswers] = useState(0);
  if (rejection !== seenRejection) {
    setSeenRejection(rejection);
    if (rejection?.command === 'answer-dilemma') setRejectedAnswers(rejectedAnswers + 1);
  }

  const { position } = game.round;
  const anonymous = isAnonymous(game);
  const answered = selfAnswered(game);
  const skipped = selfSkipped(game);
  const isHost = game.hostId === game.playerId;
  const pending = anonymous
    ? undefined
    : game.players.filter((player) => !player.left && !hasAnswered(player));
  const openReveal = () => setIsRevealOpen(true);
  const restart = isHost ? () => send({ type: 'restart-game' }) : undefined;
  const leave = () => {
    send({ type: 'leave-room' });
    void navigate(HOME_PATH);
  };

  return (
    <>
      {skipped || (answered && !isChanging) ? (
        <WaitingScreen
          game={game}
          onChange={skipped ? undefined : () => setIsChanging(true)}
          onRevealEarly={openReveal}
          onShowQr={onShowQr}
          onRestart={restart}
          onLeave={leave}
        />
      ) : (
        <DilemmaScreen
          onShowQr={onShowQr}
          key={`${position}:${rejectedAnswers}`}
          game={game}
          onAnswer={answerDilemma}
          onDone={() => setIsChanging(false)}
          onRevealEarly={isHost ? openReveal : undefined}
          onRestart={restart}
          onReport={(reported, reason, comment) =>
            send({
              type: 'report-dilemma',
              dilemmaId: reported,
              reason,
              language: deviceLanguage(i18n),
              ...(comment.trim() && { comment: comment.trim() }),
            })
          }
          onSkip={(skippedId) => send({ type: 'skip-dilemma', dilemmaId: skippedId })}
          onLeave={leave}
        />
      )}
      <RevealEarlyDialog
        open={isRevealOpen}
        onOpenChange={setIsRevealOpen}
        pendingCount={pendingCountOf(game)}
        pending={pending}
        onReveal={() => {
          send({ type: 'reveal-early' });
          setIsRevealOpen(false);
        }}
      />
    </>
  );
}
