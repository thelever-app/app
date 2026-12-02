import type { ReportReasonDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isAnonymous } from '../components/players.ts';
import type { Shared } from '../game/game-menu.tsx';
import { ResultsStep } from '../phases/results-phase.tsx';
import { EndScreen } from '../results/end-screen.tsx';
import { GroupScreen } from '../results/group-screen.tsx';
import { KnowsScreen } from '../results/knows-screen.tsx';
import { RankingScreen } from '../results/ranking-screen.tsx';
import { ResultsHeader } from '../results/results-header.tsx';
import { TitleScreen } from '../results/title-screen.tsx';
import { groupScreens, resultsScreens, shownTitles } from '../results/titles.ts';
import styles from '../results/results.module.css';
import { REVEAL_INTRO_MS, RevealIntro } from '../reveal/reveal-intro.tsx';
import { RevealScreen } from '../reveal/reveal-screen.tsx';
import { type ClaimedSentGame, sentPlayOf, sentRevealOf } from './sent-game-view.ts';

/** Where the member is in the result: the passage, a reveal, a screen of the results, or the end. */
type Stage =
  | { readonly kind: 'intro' }
  | { readonly kind: 'reveal'; readonly position: number }
  | { readonly kind: 'results'; readonly step: number }
  | { readonly kind: 'end' };

const SEEN_KEY = 'thelever.sentGameSeen.';

/** Whether the device already went through the result of the sent game to its end. */
function seen(sentGameId: string): boolean {
  try {
    return localStorage.getItem(`${SEEN_KEY}${sentGameId}`) !== null;
  } catch {
    return false;
  }
}

/** The device went through the result: next time, it opens at the end. */
function rememberSeen(sentGameId: string): void {
  try {
    localStorage.setItem(`${SEEN_KEY}${sentGameId}`, '1');
  } catch {
    // A browser that keeps nothing shows the result from its start every time.
  }
}

interface SentGameResultProps {
  readonly game: ClaimedSentGame;
  readonly onLike: (position: number, liked: boolean) => Promise<void>;
  readonly onReport: (dilemmaId: string, reason: ReportReasonDto, comment: string) => void;
  readonly onShareLink: () => Promise<Shared>;
  readonly onSendAnother: () => void;
  /** When the result is deleted, as the screen says it. */
  readonly deletion: string;
  readonly onHome: () => void;
}

/**
 * The result of a sent game, as the end of a game in a room, each member on their own: one passage
 * to every reveal, each reveal without reactions, the screens of the results and the end. Who went
 * through it all once finds the end when they open the link again.
 */
export function SentGameResult({
  game,
  onLike,
  onReport,
  onShareLink,
  onSendAnother,
  deletion,
  onHome,
}: SentGameResultProps) {
  const { t } = useTranslation();
  const [stage, setStage] = useState<Stage>(() =>
    seen(game.sentGameId) ? { kind: 'end' } : { kind: 'intro' },
  );
  const count = game.dilemmaCount;

  useEffect(() => {
    if (stage.kind !== 'intro') return;
    const hide = setTimeout(() => setStage({ kind: 'reveal', position: 0 }), REVEAL_INTRO_MS);
    return () => clearTimeout(hide);
  }, [stage.kind]);
  useEffect(() => {
    if (stage.kind === 'end') rememberSeen(game.sentGameId);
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
    const { position } = stage;
    const reveal = sentRevealOf(game, position)!;
    const isLast = position === count - 1;
    return (
      <RevealScreen
        key={position}
        game={sentPlayOf(game, position)}
        reveal={reveal}
        isLast={isLast}
        onReady={() =>
          setStage(
            isLast ? { kind: 'results', step: 0 } : { kind: 'reveal', position: position + 1 },
          )
        }
        onMoveEveryoneOn={undefined}
        onShareLink={onShareLink}
        onLike={() => onLike(position, true)}
        onUnlike={() => onLike(position, false)}
        onReport={(reason, comment) => onReport(reveal.dilemmaId, reason, comment)}
      />
    );
  }

  const play = sentPlayOf(game, count - 1);
  if (stage.kind === 'end') {
    return (
      <EndScreen game={play} onLeave={onHome} onSendAnother={onSendAnother} deletion={deletion} />
    );
  }

  const anonymous = isAnonymous(play);
  const titles = shownTitles(play, anonymous);
  const group = anonymous ? groupScreens(play) : [];
  const total = resultsScreens(play, anonymous);
  const { step } = stage;
  const label = t('results.label', { step: step + 1, total });
  const back = () =>
    setStage(
      step > 0 ? { kind: 'results', step: step - 1 } : { kind: 'reveal', position: count - 1 },
    );
  const nextButton = (text: string, to: Stage) => (
    <button type="button" className={styles.next} onClick={() => setStage(to)}>
      {text}
    </button>
  );
  if (step >= total - 1) {
    return (
      <RankingScreen
        game={play}
        label={label}
        next={nextButton(t('ranking.next'), { kind: 'end' })}
        onBack={back}
        onShareLink={onShareLink}
      />
    );
  }
  const title = titles[step];
  const groupScreen = group[step - titles.length];
  const nextLabel = anonymous && step === total - 2 ? t('results.toRanking') : t('results.next');
  return (
    <ResultsStep
      header={<ResultsHeader game={play} label={label} onShareLink={onShareLink} />}
      next={nextButton(nextLabel, { kind: 'results', step: step + 1 })}
      onBack={back}
    >
      {title ? (
        <TitleScreen key={step} game={play} title={title} position={step} total={titles.length} />
      ) : groupScreen ? (
        <GroupScreen
          key={step}
          game={play}
          screen={groupScreen}
          position={step - titles.length}
          total={group.length}
        />
      ) : (
        <KnowsScreen game={play} />
      )}
    </ResultsStep>
  );
}
