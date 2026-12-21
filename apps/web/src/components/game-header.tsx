import type { GameStateDto } from '@thelever-app/protocol';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from './icon.tsx';
import { usePlayerName } from './players.ts';
import styles from './game-header.module.css';

type Player = GameStateDto['players'][number];

/** How many players fit in the head of a game at 320 px; the rest are shown as +N. */
export const VISIBLE_PLAYERS = 4;

interface GameHeaderProps {
  /** The way back, before the label, where the screen has one: «Volver a la liga». */
  readonly back?: { readonly label: string; readonly onClick: () => void } | undefined;
  /**
   * Where the player is: «Dilema 2 de 6 · Revelación», «Resultados · 3 de 8». On a second line if it
   * does not fit on one; before a stage, the name of a league, on one line and cut if it does not fit.
   */
  readonly label: ReactNode;
  /** What follows the label and is never cut: «Revelación del día» after the name of a league. */
  readonly stage?: string | undefined;
  /** What goes right of the label: the time of the round, or «Buen dilema». */
  readonly action?: ReactNode;
  /** «Más opciones», at the end of the first row. */
  readonly menu?: ReactNode;
  /** What follows the first row: the line of the game, the players. */
  readonly children?: ReactNode;
}

/** The head of every screen of a game, on the surface from edge to edge. */
export function GameHeader({ back, label, stage, action, menu, children }: GameHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.top}>
        {back && (
          <button
            type="button"
            className={styles.back}
            aria-label={back.label}
            onClick={back.onClick}
          >
            <Icon name="arrowBack" />
          </button>
        )}
        <p className={styles.position} data-stage={stage !== undefined || undefined}>
          <span className={styles.label}>{label}</span>
          {stage !== undefined && (
            <>
              {' '}
              <span className={styles.stage}>· {stage}</span>
            </>
          )}
        </p>
        {action}
        {menu}
      </div>
      {children}
    </header>
  );
}

/** Who is in the game, the player first, as in the head of the decision. */
export function GamePlayers({
  players,
  selfId,
  onOpen,
}: {
  readonly players: readonly Player[];
  readonly selfId: string;
  /** Opens the menu of another player, to report their nickname; none where it cannot be done. */
  readonly onOpen?: (player: Player) => void;
}) {
  const { t } = useTranslation();
  const nameOf = usePlayerName();
  const inGame = [
    ...players.filter(({ left, playerId }) => !left && playerId === selfId),
    ...players.filter(({ left, playerId }) => !left && playerId !== selfId),
  ];
  const visible = inGame.slice(0, VISIBLE_PLAYERS);
  const hidden = inGame.length - visible.length;
  return (
    <div className={styles.players}>
      <ul className={styles.avatars}>
        {visible.map((player) => (
          <li key={player.playerId} className={styles.player} title={nameOf(player)}>
            {onOpen && player.playerId !== selfId ? (
              <button
                type="button"
                className={styles.avatarButton}
                aria-label={t('playerMenu.open', { name: nameOf(player) })}
                onClick={() => onOpen(player)}
              >
                <Avatar
                  avatar={player.avatar}
                  size="s"
                  dimmed={!player.connected}
                  name={nameOf(player)}
                />
              </button>
            ) : (
              <>
                <Avatar
                  avatar={player.avatar}
                  size="s"
                  dimmed={!player.connected}
                  name={nameOf(player)}
                />
                <span className={styles.hidden}>{nameOf(player)}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <span className={styles.more}>{t('progressStrip.more', { count: hidden })}</span>
      )}
    </div>
  );
}
