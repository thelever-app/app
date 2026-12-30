import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { isAnonymous, selfAnswered } from '../components/players.ts';
import { RoomNotices } from '../components/room-notices.tsx';
import {
  AnonymousNotice,
  rememberToldAnonymous,
  toldAnonymousGame,
} from '../game/anonymous-notice.tsx';
import { GameMenu } from '../game/game-menu.tsx';
import { LateJoinNotice, useJoinedLate } from '../game/late-join-notice.tsx';
import { NewHostNotice } from '../game/new-host-notice.tsx';
import { LobbyScreen } from '../lobby/lobby-screen.tsx';
import { QrScreen } from '../lobby/qr-screen.tsx';
import { DecisionPhase } from '../phases/decision-phase.tsx';
import { ResultsPhase } from '../phases/results-phase.tsx';
import { RevealPhase } from '../phases/reveal-phase.tsx';
import { RoomApiProvider } from '../room/room-api-context.tsx';
import type { ConnectedRoom } from '../room/connect-room.ts';
import { useOpenRoom } from '../room/open-room-context.tsx';
import { RequestToComeBackSheet } from '../room/request-to-come-back-sheet.tsx';
import { RoomProvider, useRoom } from '../room/room-provider.tsx';
import { RoomMoments } from '../sound/room-moments.tsx';
import { NoReturnScreen } from './no-return-screen.tsx';
import { useGoHome } from '../navigation/app-history.ts';

/**
 * /rooms/:roomId: the link to that room opens when the screen does and closes when it goes, and
 * the room decides what shows: its lobby, or its game once the player has one.
 */
export function RoomScreen() {
  const { t } = useTranslation();
  const goHome = useGoHome();
  const { roomId = '' } = useParams();
  const openRoom = useOpenRoom();
  const [room, setRoom] = useState<ConnectedRoom | undefined>(undefined);

  useEffect(() => {
    // The link may open after the screen went, or after it moved to another room: then it closes.
    let current = true;
    let opened: ConnectedRoom | undefined;
    openRoom(roomId).then(
      (connected) => {
        if (current) {
          opened = connected;
          setRoom(connected);
        } else {
          connected.connection.close();
        }
      },
      (error: unknown) => console.error(error),
    );
    return () => {
      current = false;
      opened?.connection.close();
      setRoom(undefined);
    };
  }, [openRoom, roomId]);

  const connecting = <p>{t('app.connecting')}</p>;
  if (!room) return connecting;
  return (
    <RoomApiProvider api={room.api}>
      <RoomProvider
        connection={room.connection}
        fallback={connecting}
        // Who was expelled and comes back asks the host; who is expelled now is told so.
        rejected={(code, expelledInside) =>
          code === 'player-expelled' && !expelledInside ? (
            <Navigate to={`/rooms/${roomId}/come-back`} replace />
          ) : (
            <NoReturnScreen
              code={code}
              onReload={() => window.location.reload()}
              onHome={() => goHome()}
            />
          )
        }
      >
        <RoomNotices />
        <RequestToComeBackSheet />
        <RoomMoments />
        <RoomContent />
      </RoomProvider>
    </RoomApiProvider>
  );
}

/**
 * The lobby, or the game: first the notice of who has just joined it late, then its round, and
 * after the last one its results and its end.
 */
export function RoomContent() {
  const goHome = useGoHome();
  const { lobby, game, send } = useRoom();
  const { joinedLate, forget } = useJoinedLate();
  // Here, so the QR stays while someone scans it although the round changes phase.
  const [isQrOpen, setIsQrOpen] = useState(false);
  // The game whose notice of an anonymous room the player has read, so it shows once per game,
  // also after reloading the page.
  const [toldAnonymous, setToldAnonymous] = useState(toldAnonymousGame);
  if (lobby) return <LobbyScreen />;
  const showQr = () => setIsQrOpen(true);
  // The notices that cover the round keep the menu of the game, to leave or invite from them too.
  const menu = game && (
    <GameMenu
      code={game.code}
      onShowQr={showQr}
      onLeave={() => {
        send({ type: 'leave-room' });
        goHome();
      }}
    />
  );
  const firstDecision =
    game?.stage.kind === 'rounds' && game.round.position === 0 && game.round.phase === 'decision';
  const tellAnonymous =
    game !== undefined &&
    firstDecision &&
    isAnonymous(game) &&
    !selfAnswered(game) &&
    toldAnonymous !== game.gameId;
  let content: ReactNode;
  if (game && joinedLate) {
    content = <LateJoinNotice game={game} onEnter={forget} menu={menu} />;
  } else if (game && tellAnonymous) {
    content = (
      <AnonymousNotice
        menu={menu}
        onStart={() => {
          rememberToldAnonymous(game.gameId);
          setToldAnonymous(game.gameId);
        }}
      />
    );
  } else if (game && game.stage.kind !== 'rounds') {
    content = <ResultsPhase onShowQr={showQr} />;
  } else if (game?.round.phase === 'reveal') {
    content = <RevealPhase onShowQr={showQr} />;
  } else {
    content = <DecisionPhase onShowQr={showQr} />;
  }
  return (
    <>
      {/* A screen of its own for each game: who comes back straight into the next one starts it
          afresh, with nothing of what they had on the screen of the last. */}
      <Fragment key={game?.gameId}>{content}</Fragment>
      {game && isQrOpen && <QrScreen code={game.code} onClose={() => setIsQrOpen(false)} />}
      <NewHostNotice />
    </>
  );
}
