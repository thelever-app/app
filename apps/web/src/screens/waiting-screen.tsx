import type { GameStateDto } from '@thelever-app/protocol';
import { useTranslation } from 'react-i18next';
import { PlayerList } from '../components/player-list.tsx';
import { isAnonymous, pendingCountOf } from '../components/players.ts';
import { StationLine } from '../components/station-line.tsx';
import { StatusScreen } from '../components/status-screen.tsx';
import { GameMenu } from '../game/game-menu.tsx';
import { GameTimer } from '../game/game-timer.tsx';
import styles from './waiting-screen.module.css';

interface WaitingScreenProps {
  readonly game: GameStateDto;
  /** Back to the dilemma of the round, to change the answer while it is not revealed; none after skipping it. */
  readonly onChange: (() => void) | undefined;
  readonly onRevealEarly: () => void;
  readonly onShowQr: () => void;
  /** Only for the host: takes everyone back to the lobby, once confirmed. */
  readonly onRestart?: (() => void) | undefined;
  readonly onLeave: () => void;
}

/** «Esperando a los demás»: the player answered the dilemma of the round; the host may reveal it now. */
export function WaitingScreen({
  game,
  onChange,
  onRevealEarly,
  onShowQr,
  onRestart,
  onLeave,
}: WaitingScreenProps) {
  const { t } = useTranslation();
  const total = game.dilemmas.length;
  const { position } = game.round;
  const isHost = game.hostId === game.playerId;
  const host = game.players.find(({ playerId }) => playerId === game.hostId)?.nickname ?? '';

  return (
    <StatusScreen
      header={
        <header className={styles.header}>
          <div className={styles.top}>
            <p className={styles.position}>
              {t('waiting.position', { position: position + 1, total })}
            </p>
            <GameTimer game={game} />
            <GameMenu
              code={game.code}
              onShowQr={onShowQr}
              onRevealEarly={isHost ? onRevealEarly : undefined}
              onRestart={onRestart}
              onLeave={onLeave}
            />
          </div>
          <StationLine stations={total} passed={position} />
        </header>
      }
      title={t('waiting.title')}
      text={t('waiting.subtitle')}
      change={onChange && { label: t('waiting.change'), onClick: onChange }}
      footer={
        isHost ? (
          <>
            <button type="button" className={styles.launch} onClick={onRevealEarly}>
              {t('waiting.revealEarly')}
            </button>
            <p className={styles.caption}>
              {t('waiting.revealCaption', { count: pendingCountOf(game) })}
            </p>
          </>
        ) : (
          <p className={styles.guest}>{t('waiting.guest', { host })}</p>
        )
      }
    >
      <PlayerList game={game} anonymous={isAnonymous(game)} />
    </StatusScreen>
  );
}
