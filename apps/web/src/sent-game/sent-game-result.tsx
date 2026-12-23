import type { ReportReasonDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isAnonymous } from '../components/players.ts';
import type { Shared } from '../game/game-menu.tsx';
import { ResultsScreenShown, ResultsStep } from '../phases/results-phase.tsx';
import type { PlayedDilemma } from '../results/send-dilemma-sheet.tsx';
import { RankingScreen } from '../results/ranking-screen.tsx';
import { ResultsHeader } from '../results/results-header.tsx';
import { ResultsStrip } from '../results/results-strip.tsx';
import { resultsScreensOf } from '../results/titles.ts';
import styles from '../results/results.module.css';
import { REVEAL_INTRO_MS, RevealIntro } from '../reveal/reveal-intro.tsx';
import { RevealScreen } from '../reveal/reveal-screen.tsx';
import { rememberResultSeen, resultSeen } from './result-seen.ts';
import { SentEndScreen } from './sent-end-screen.tsx';
import { type ReviewPlace, ReviewStrip } from './review-strip.tsx';
import { type ClaimedSentGame, sentPlayOf, sentRevealOf } from './sent-game-view.ts';

/** Where the member is in the result: the passage, a reveal, a screen of the results, or the end. */
type Stage =
  | { readonly kind: 'intro' }
  | { readonly kind: 'reveal'; readonly position: number; readonly reviewing?: boolean }
  | { readonly kind: 'results'; readonly step: number; readonly reviewing?: boolean }
  | { readonly kind: 'end' };

interface SentGameResultProps {
  readonly game: ClaimedSentGame;
  readonly onLike: (position: number, liked: boolean) => Promise<void>;
  readonly onReport: (
    dilemmaId: string,
    reason: ReportReasonDto,
    comment: string,
  ) => void | Promise<unknown>;
  readonly onShareLink: () => Promise<Shared>;
  readonly onSendAnother: () => void;
  /** A dilemma of the game the member played, chosen on a sheet, to another group. */
  readonly onSendDilemma: (dilemma: PlayedDilemma) => void;
  /** When the result is deleted, as the screen says it. */
  readonly deletion: string;
  readonly onHome: () => void;
}

/**
 * The result of a sent game, as the end of a game in a room, each member on their own: one passage
 * to every reveal, each reveal without reactions, the screens of the results, straight to any of
 * them from the strip, and the end, which goes back to them and to the reveals, which then have a
 * strip of their own to go straight to any of them. Who went through it all once finds the
 * end when they open the link again.
 */
export function SentGameResult({
  game,
  onLike,
  onReport,
  onShareLink,
  onSendAnother,
  onSendDilemma,
  deletion,
  onHome,
}: SentGameResultProps) {
  const { t } = useTranslation();
  const [stage, setStage] = useState<Stage>(() =>
    resultSeen(game.sentGameId) ? { kind: 'end' } : { kind: 'intro' },
  );
  const count = game.dilemmaCount;

  useEffect(() => {
    if (stage.kind !== 'intro') return;
    const hide = setTimeout(() => setStage({ kind: 'reveal', position: 0 }), REVEAL_INTRO_MS);
    return () => clearTimeout(hide);
  }, [stage.kind]);
  useEffect(() => {
    if (stage.kind === 'end') rememberResultSeen(game.sentGameId);
  }, [stage.kind, game.sentGameId]);

  if (stage.kind === 'intro') {
    const reveal = sentRevealOf(game, 0)!;
    const voted = game.members.filter(({ finished }) => finished).length;
    return (
      <RevealIntro
        game={sentPlayOf(game, 0)}
        reveal={reveal}
        eyebrow={t('sentGame.who.gameOf', { sender: game.sender.nickname })}
        answered={t('sentGame.reveal.voted', { count: voted, total: game.members.length })}
      />
    );
  }

  if (stage.kind === 'reveal') {
    const { position, reviewing = false } = stage;
    const reveal = sentRevealOf(game, position)!;
    const isLast = position === count - 1;
    const play = sentPlayOf(game, count - 1);
    const ranking = resultsScreensOf(play, isAnonymous(play)).length - 1;
    const goTo = (place: ReviewPlace) =>
      setStage(
        place.kind === 'reveal'
          ? { kind: 'reveal', position: place.position, reviewing: true }
          : place.kind === 'results'
            ? { kind: 'results', step: ranking, reviewing: true }
            : { kind: 'end' },
      );
    return (
      <RevealScreen
        key={position}
        game={sentPlayOf(game, position)}
        reveal={reveal}
        isLast={isLast}
        onReady={() =>
          setStage(
            isLast
              ? { kind: 'results', step: reviewing ? ranking : 0, reviewing }
              : { kind: 'reveal', position: position + 1, reviewing },
          )
        }
        {...(reviewing && {
          // Going back to the reveals, the header still says which one it is.
          label: t('reveal.position', { position: position + 1, total: count }),
          strip: <ReviewStrip dilemmaCount={count} current={position} onGo={goTo} />,
          onBack: () =>
            goTo(position > 0 ? { kind: 'reveal', position: position - 1 } : { kind: 'end' }),
          nextLabel: isLast ? t('end.review') : t('reveal.next'),
        })}
        onMoveEveryoneOn={undefined}
        onHome={onHome}
        onShareLink={onShareLink}
        onLike={() => onLike(position, true)}
        onUnlike={() => onLike(position, false)}
        onReport={(reason, comment) => onReport(reveal.dilemmaId, reason, comment)}
      />
    );
  }

  const play = sentPlayOf(game, count - 1);
  const screens = resultsScreensOf(play, isAnonymous(play));
  const ranking = screens.length - 1;
  if (stage.kind === 'end') {
    return (
      <SentEndScreen
        game={play}
        onHome={onHome}
        onSendAnother={onSendAnother}
        onSendDilemma={onSendDilemma}
        deletion={deletion}
        onReview={() => setStage({ kind: 'results', step: ranking })}
        onReviewDilemmas={() => setStage({ kind: 'reveal', position: 0, reviewing: true })}
        sentGame={{ id: game.sentGameId, ambience: game.settings.ambience }}
      />
    );
  }

  const { step, reviewing = false } = stage;
  const label = t('results.label', { step: step + 1, total: screens.length });
  const go = (index: number) => setStage({ kind: 'results', step: index, reviewing });
  const back = () =>
    step > 0 ? go(step - 1) : setStage({ kind: 'reveal', position: count - 1, reviewing });
  const strip = <ResultsStrip screens={screens} current={step} onGo={go} />;
  const nextButton = (text: string, to: Stage) => (
    <button type="button" className={styles.next} onClick={() => setStage(to)}>
      {text}
    </button>
  );
  if (step >= ranking) {
    return (
      <RankingScreen
        game={play}
        label={label}
        next={nextButton(t('ranking.next'), { kind: 'end' })}
        onBack={back}
        onShareLink={onShareLink}
        strip={strip}
      />
    );
  }
  const nextLabel =
    isAnonymous(play) && step === ranking - 1 ? t('results.toRanking') : t('results.next');
  return (
    <ResultsStep
      header={<ResultsHeader game={play} label={label} onShareLink={onShareLink} />}
      strip={strip}
      next={nextButton(nextLabel, { kind: 'results', step: step + 1, reviewing })}
      onBack={back}
    >
      <ResultsScreenShown game={play} screen={screens[step]!} />
    </ResultsStep>
  );
}
