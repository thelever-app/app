import { inRoom, type PlayState } from '../game/play-state.ts';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GameHeader, GamePlayers } from '../components/game-header.tsx';
import { Icon } from '../components/icon.tsx';
import { usePlayerName } from '../components/players.ts';
import { GameMenu, type Shared } from '../game/game-menu.tsx';
import styles from './results.module.css';

/** How long the notice of who moved everyone on stays in the strip. */
const MOVED_ON_NOTICE_MS = 4000;

interface ResultsHeaderProps {
  readonly game: PlayState;
  readonly label: string;
  /** In a room: its QR, its group and the way out. */
  readonly onShowQr?: (() => void) | undefined;
  readonly onShowGroup?: (() => void) | undefined;
  readonly onLeave?: (() => void) | undefined;
  /** In a sent game: shares its link. */
  readonly onShareLink?: (() => Promise<Shared>) | undefined;
}

/**
 * The top of each screen of the results: where they are, the menu and who is in the game; for a few
 * seconds after someone moved everyone on, who it was, without covering anything below.
 */
export function ResultsHeader({
  game,
  label,
  onShowQr,
  onShowGroup,
  onLeave,
  onShareLink,
}: ResultsHeaderProps) {
  const { t } = useTranslation();
  const nameOf = usePlayerName();
  const room = inRoom(game) ? game : undefined;
  // Each member of a sent game looks at its results alone: nobody moves anyone on.
  const step = room?.stage.step ?? null;
  const movedOnBy = room?.stage.movedOnBy ?? null;
  const [seenStep, setSeenStep] = useState(step);
  const [mover, setMover] = useState(movedOnBy);
  if (step !== seenStep) {
    setSeenStep(step);
    setMover(movedOnBy);
  }
  useEffect(() => {
    if (mover === null) return;
    const hide = setTimeout(() => setMover(null), MOVED_ON_NOTICE_MS);
    return () => clearTimeout(hide);
  }, [mover, seenStep]);
  const moverPlayer = game.players.find(
    ({ playerId }) => playerId === mover && playerId !== game.playerId,
  );

  return (
    <GameHeader
      label={label}
      menu={
        <GameMenu
          code={room?.code}
          onShowQr={onShowQr}
          onShareLink={onShareLink}
          onShowGroup={onShowGroup}
          onLeave={onLeave}
        />
      }
    >
      {room && (
        <div className={styles.strip}>
          <GamePlayers players={room.players} selfId={room.playerId} />
          {moverPlayer && (
            <span role="status" className={styles.movedOn}>
              <Icon name="arrowForward" size={16} />
              {t('progressStrip.movedOn', { name: nameOf(moverPlayer) })}
            </span>
          )}
        </div>
      )}
    </GameHeader>
  );
}
