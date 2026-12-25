import type { GameStateDto } from '@thelever-app/protocol';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { inRoom, type PlayState } from '../game/play-state.ts';
import styles from './move-on-button.module.css';
import { HOLD_MS, useHold } from './use-hold.ts';

interface MoveOnButtonProps {
  /** In a sent game, each member moves on alone. */
  readonly game: PlayState;
  /** What the button says until the player is ready: «Siguiente dilema», «Ver resultados»… */
  readonly label: string;
  /** The player is ready to move on. */
  readonly onReady: () => void;
  /** In a room: moves everyone on without waiting for them to be ready. */
  readonly onMoveEveryoneOn: (() => void) | undefined;
}

/**
 * How the player moves on with the group from the reveal or a screen of the results: they say they
 * are ready, and the screen shows how many of those connected are. Once ready, in a room, they can
 * move everyone on without waiting, holding the button down: it is where they have just tapped, and
 * a second tap would take the whole group with it.
 */
export function MoveOnButton({ game, label, onReady, onMoveEveryoneOn }: MoveOnButtonProps) {
  if (!inRoom(game)) {
    return (
      <div className={styles.moveOn}>
        <button type="button" className={styles.button} onClick={onReady}>
          {label}
        </button>
      </div>
    );
  }
  return (
    <TogetherButton
      game={game}
      label={label}
      onReady={onReady}
      onMoveEveryoneOn={onMoveEveryoneOn}
    />
  );
}

/** Ready, then waiting for the rest or moving everyone on. */
function TogetherButton({
  game,
  label,
  onReady,
  onMoveEveryoneOn,
}: MoveOnButtonProps & { readonly game: GameStateDto }) {
  const { t } = useTranslation();
  const present = game.players.filter(({ connected, left }) => connected && !left);
  const ready = present.filter(({ playerId }) => game.readyToMoveOn.includes(playerId)).length;
  const youAreReady = game.readyToMoveOn.includes(game.playerId);
  const { held, handlers } = useHold(youAreReady ? onMoveEveryoneOn : undefined);

  return (
    <div className={styles.moveOn}>
      {ready > 0 && (
        <p role="status" className={styles.count}>
          {t('moveOn.readyCount', { ready, of: present.length })}
        </p>
      )}
      {!youAreReady ? (
        <button type="button" className={styles.button} onClick={onReady}>
          {label}
        </button>
      ) : onMoveEveryoneOn ? (
        <button
          type="button"
          className={styles.hold}
          data-held={held || undefined}
          style={{ '--hold': `${HOLD_MS}ms` } as CSSProperties}
          {...handlers}
        >
          <span aria-hidden="true" className={styles.fill} />
          <span className={styles.label}>{t('moveOn.everyone')}</span>
        </button>
      ) : (
        <button type="button" className={styles.button} disabled>
          {t('moveOn.waiting')}
        </button>
      )}
    </div>
  );
}
