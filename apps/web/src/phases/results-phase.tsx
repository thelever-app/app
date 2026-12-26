import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FooterBack } from '../components/footer-back.tsx';
import { GroupProgressSheet } from '../components/group-progress-sheet.tsx';
import { MoveOnButton } from '../components/move-on-button.tsx';
import { isAnonymous } from '../components/players.ts';
import { RoomEndScreen } from '../results/room-end-screen.tsx';
import { KnowsScreen } from '../results/knows-screen.tsx';
import { RankingScreen } from '../results/ranking-screen.tsx';
import { ResultsHeader } from '../results/results-header.tsx';
import { RESULTS_INTRO_MS, ResultsIntro } from '../results/results-intro.tsx';
import { GroupScreen } from '../results/group-screen.tsx';
import { TitleScreen } from '../results/title-screen.tsx';
import { type ResultsScreen, resultsScreensOf } from '../results/titles.ts';
import { RankingWait } from '../results/ranking-wait.tsx';
import { ResultsStrip } from '../results/results-strip.tsx';
import type { PlayState } from '../game/play-state.ts';
import styles from '../results/results.module.css';
import { useGame } from '../room/room-provider.tsx';
import { useGoHome } from '../navigation/app-history.ts';
import { useNavigate, useParams } from 'react-router';
import { SEND_PATH } from '../sent-game/sent-game-paths.ts';
import type { SendDilemma } from '../sent-game/send-screen.tsx';

/**
 * After the last round, a brief passage and the game results, and then the end of the game. In a
 * nominal room, each title won, who knows the player best and the ranking; in an anonymous one,
 * each title won but El Mentalista, the screens of the group and the ranking of who reads the group
 * best, which marks El Mentalista. Each player goes through the screens before the ranking at their
 * own pace, straight to any of them from the strip; the ranking waits until everyone reaches it, or
 * until someone moves everyone on, and then everyone sees it and goes on to the end together.
 * From the end, each one comes back to the results on their own device.
 */
export function ResultsPhase({ onShowQr }: { readonly onShowQr: () => void }) {
  const { t } = useTranslation();
  const goHome = useGoHome();
  const navigate = useNavigate();
  const { roomId = '' } = useParams();
  const { game, send } = useGame();
  const [isGroupOpen, setIsGroupOpen] = useState(false);
  const step = game.stage.step ?? 0;
  const anonymous = isAnonymous(game);
  const screens = resultsScreensOf(game, anonymous);
  const ranking = screens.length - 1;
  // The group reaches the ranking at the last step of the results: with nothing before it, the first.
  const rankingOpen = game.stage.kind === 'ended' || step >= Math.min(1, ranking);

  // The passage shows when the results open on their first step: coming from the last round.
  const [intro, setIntro] = useState(game.stage.kind === 'results' && step === 0);
  useEffect(() => {
    if (!intro) return;
    const hide = setTimeout(() => setIntro(false), RESULTS_INTRO_MS);
    return () => clearTimeout(hide);
  }, [intro]);

  // The screen the player is on: when the ranking opens, everyone goes to it.
  const [shown, setShown] = useState(rankingOpen ? ranking : 0);
  const [openSeen, setOpenSeen] = useState(rankingOpen);
  if (rankingOpen !== openSeen) {
    setOpenSeen(rankingOpen);
    if (rankingOpen) setShown(ranking);
  }
  // From the end, the player comes back to the results on their own.
  const [reviewing, setReviewing] = useState(false);
  // Who the host was when the end came: the role passes on as players leave it.
  const [hostAtTheEnd, setHostAtTheEnd] = useState<string>();
  if (game.stage.kind === 'ended' && hostAtTheEnd === undefined) setHostAtTheEnd(game.hostId);

  const leave = () => {
    send({ type: 'leave-room' });
    goHome();
  };
  if (game.stage.kind === 'ended' && !reviewing) {
    return (
      <RoomEndScreen
        roomId={roomId}
        game={game}
        endedAsHost={hostAtTheEnd === game.playerId}
        onLeave={leave}
        onRematch={() => send({ type: 'start-rematch' })}
        onSendDilemma={({ dilemmaId, text }) => {
          // Who sends leaves the room, as from any other way out; its link brings them back.
          send({ type: 'leave-room' });
          const state: SendDilemma = {
            ambience: game.ambience,
            dilemma: { dilemmaId, text, from: 'room' },
          };
          void navigate(SEND_PATH, { state });
        }}
        onReview={() => {
          setShown(ranking);
          setReviewing(true);
        }}
      />
    );
  }
  if (intro) return <ResultsIntro game={game} />;

  // The steps of the results come after the last round, at the positions that follow it. Who
  // joined once the rounds were over only watches them.
  const fromPosition = game.dilemmas.length + step;
  const ready = game.readyToMoveOn.includes(game.playerId);
  // Reaching the ranking before it opens, the player is ready for it.
  const go = (index: number) => {
    setShown(index);
    if (index === ranking && !rankingOpen && game.inGame && !ready) {
      send({ type: 'ready-to-move-on', fromPosition });
    }
  };
  const withTheGroup = (label: string) =>
    game.inGame ? (
      <MoveOnButton
        game={game}
        label={label}
        onReady={() => send({ type: 'ready-to-move-on', fromPosition })}
        onMoveEveryoneOn={() => send({ type: 'move-on', fromPosition })}
      />
    ) : undefined;
  const back = shown > 0 ? () => go(shown - 1) : undefined;
  const label = t('results.label', { step: shown + 1, total: screens.length });
  const strip = (
    <ResultsStrip screens={screens} current={shown} onGo={go} rankingWaits={!rankingOpen} />
  );
  const header = (
    <ResultsHeader
      game={game}
      label={label}
      onShowQr={onShowQr}
      onShowGroup={() => setIsGroupOpen(true)}
      onLeave={leave}
    />
  );
  const groupSheet = (
    <GroupProgressSheet game={game} open={isGroupOpen} onOpenChange={setIsGroupOpen} />
  );

  if (shown === ranking && reviewing) {
    return (
      <RankingScreen
        game={game}
        label={label}
        next={
          <button type="button" className={styles.next} onClick={() => setReviewing(false)}>
            {t('results.toTheEnd')}
          </button>
        }
        onBack={back}
        onLeave={leave}
        onShowQr={onShowQr}
        strip={strip}
      />
    );
  }
  if (shown === ranking && rankingOpen) {
    return (
      <RankingScreen
        game={game}
        label={label}
        next={withTheGroup(t('ranking.next'))}
        onBack={back}
        onLeave={leave}
        onShowQr={onShowQr}
        strip={strip}
      />
    );
  }
  if (shown === ranking) {
    const missing = game.players
      .filter(({ connected, left }) => connected && !left)
      .filter(({ playerId }) => !game.readyToMoveOn.includes(playerId))
      .map(({ nickname }) => nickname);
    return (
      <ResultsStep
        header={header}
        strip={strip}
        next={withTheGroup(t('ranking.next'))}
        onBack={back}
      >
        <RankingWait missing={missing} />
        {groupSheet}
      </ResultsStep>
    );
  }

  // In an anonymous room, the last screen before the ranking says where it goes.
  const nextLabel = anonymous && shown === ranking - 1 ? t('results.toRanking') : t('results.next');
  return (
    <ResultsStep
      header={header}
      strip={strip}
      next={
        <button type="button" className={styles.next} onClick={() => go(shown + 1)}>
          {nextLabel}
        </button>
      }
      onBack={back}
    >
      <ResultsScreenShown game={game} screen={screens[shown]!} />
      {groupSheet}
    </ResultsStep>
  );
}

/** What a screen of the results before the ranking shows: a title, a screen of the group or who knows you best. */
export function ResultsScreenShown({
  game,
  screen,
}: {
  readonly game: PlayState;
  readonly screen: ResultsScreen;
}) {
  switch (screen.kind) {
    case 'title':
      return <TitleScreen key={screen.position} game={game} title={screen.title} />;
    case 'group':
      return <GroupScreen key={screen.position} game={game} screen={screen.screen} />;
    default:
      return <KnowsScreen game={game} />;
  }
}

/** A screen of the results: its header, what it shows, and the ways back and on. */
export function ResultsStep({
  header,
  strip,
  next,
  onBack,
  children,
}: {
  readonly header: ReactNode;
  /** Every screen of the results, to go straight to any of them. */
  readonly strip?: ReactNode;
  /** The way on: on their own, with the group, or to the end; none for who only watches. */
  readonly next: ReactNode | undefined;
  readonly onBack: (() => void) | undefined;
  readonly children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.screen}>
      {header}
      <main className={styles.main} tabIndex={0}>
        {strip}
        {children}
      </main>
      <footer className={styles.footer}>
        {onBack && <FooterBack label={t('results.back')} onClick={onBack} />}
        {next}
      </footer>
    </div>
  );
}
