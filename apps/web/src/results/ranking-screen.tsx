import { inRoom, type PlayState } from '../game/play-state.ts';
import { type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { GroupProgressSheet } from '../components/group-progress-sheet.tsx';
import { Icon } from '../components/icon.tsx';
import { isAnonymous, usePlayerName } from '../components/players.ts';
import { GameMenu, type Shared } from '../game/game-menu.tsx';
import { Players } from '../reveal/reveal-screen.tsx';
import { TITLE_ICONS, titlesOf } from './titles.ts';
import styles from './ranking-screen.module.css';

interface RankingScreenProps {
  readonly game: PlayState;
  /** The way on: with the group, to the end of the game, or back to its screen; none for who only watches. */
  readonly next: ReactNode | undefined;
  /** In a room: the way out and its QR. */
  readonly onLeave?: (() => void) | undefined;
  readonly onShowQr?: (() => void) | undefined;
  /** In a sent game: shares its link. */
  readonly onShareLink?: (() => Promise<Shared>) | undefined;
  /** Where the ranking is among the screens of the results. */
  readonly label?: string;
  /** The player looks back, on their own, at the screen before. */
  readonly onBack?: (() => void) | undefined;
  /** Every screen of the results, to go straight to any of them. */
  readonly strip?: ReactNode;
}

/**
 * The ranking at the end of the results, with the badge of each title won. In an anonymous room,
 * who reads the group best, by the points of their distribution predictions, with El Mentalista
 * first: nobody sees what anybody voted. In a nominal one, by the points of the vote predictions.
 */
export function RankingScreen({
  game,
  next,
  onLeave,
  onShowQr,
  onShareLink,
  label,
  onBack,
  strip,
}: RankingScreenProps) {
  const { t } = useTranslation();
  const [isGroupOpen, setIsGroupOpen] = useState(false);
  const titleId = useId();
  const nominal = !isAnonymous(game);
  const room = inRoom(game) ? game : undefined;

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.top}>
          <p className={styles.label}>{label ?? t('ranking.label')}</p>
          <GameMenu
            code={room?.code}
            onShowQr={onShowQr}
            onShareLink={onShareLink}
            onShowGroup={room && (() => setIsGroupOpen(true))}
            onLeave={onLeave}
          />
        </div>
        {room && <Players players={room.players} selfId={room.playerId} />}
      </header>
      <main className={styles.main} tabIndex={0} aria-labelledby={titleId}>
        {strip}
        <div className={styles.intro}>
          {!nominal && (
            <span className={styles.badge}>
              <Icon name="visibilityOff" size={18} />
              {t('ranking.anonymous')}
            </span>
          )}
          <h1 id={titleId} className={styles.title}>
            {nominal ? t('ranking.nominalTitle') : t('ranking.title')}
          </h1>
          <p className={styles.text}>{nominal ? t('ranking.nominalText') : t('ranking.text')}</p>
        </div>
        <RankingList game={game} labelledBy={titleId} />
        <p className={styles.note}>{nominal ? t('ranking.nominalNote') : t('ranking.note')}</p>
      </main>
      <footer className={styles.footer}>
        {onBack && (
          <button type="button" className={styles.back} onClick={onBack}>
            {t('results.back')}
          </button>
        )}
        {next}
      </footer>
      {room && <GroupProgressSheet game={room} open={isGroupOpen} onOpenChange={setIsGroupOpen} />}
    </div>
  );
}

/** The players by their points, sharing a position on a tie, with the badge of each title they won. */
export function RankingList({
  game,
  labelledBy,
}: {
  readonly game: PlayState;
  /** The id of the heading that names the list. */
  readonly labelledBy: string;
}) {
  const { t } = useTranslation();
  const nameOf = usePlayerName();
  const rows = (game.ranking ?? []).flatMap((ranked) => {
    const player = game.players.find(({ playerId }) => playerId === ranked.playerId);
    return player ? [{ ...ranked, player }] : [];
  });
  return (
    <ol className={styles.ranking} aria-labelledby={labelledBy}>
      {rows.map(({ playerId, points, position, player }) => (
        <li
          key={playerId}
          className={styles.row}
          data-self={playerId === game.playerId ? '' : undefined}
        >
          <span className={styles.position}>{t('ranking.position', { position })}</span>
          <Avatar avatar={player.avatar} size="s" />
          <span className={styles.name}>{nameOf(player)}</span>
          <span className={styles.badges}>
            {titlesOf(game.results, playerId).map(({ title }) => (
              <span
                key={title}
                className={title === 'el-mentalista' ? styles.mentalist : styles.titleBadge}
                role="img"
                aria-label={t(`results.titles.${title}`)}
              >
                <Icon name={TITLE_ICONS[title]} size={18} />
              </span>
            ))}
          </span>
          <span className={styles.points}>
            {t('ranking.points', { points })}
            <span className={styles.hidden}> {t('ranking.pointsUnit')}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
