import type { GameStateDto } from '@thelever-app/protocol';
import type { PlayState } from '../game/play-state.ts';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { usePlayerName } from '../components/players.ts';
import { TITLE_ICONS, type GameTitle, type TitleHolder } from './titles.ts';
import styles from './results.module.css';

type Player = GameStateDto['players'][number];

/**
 * One title of the game on a screen of its own, as on a podium: which of the titles it is, its sign
 * and name, who won it, with their avatars and the fact that earned it, and who came right after.
 * On a tie, every winner.
 */
export function TitleScreen({
  game,
  title,
  position,
  total,
}: {
  readonly game: PlayState;
  readonly title: GameTitle;
  /** Where the title is among the titles with a screen, from 0. */
  readonly position: number;
  readonly total: number;
}) {
  const { t, i18n } = useTranslation();
  const nameOf = usePlayerName();
  const titleId = useId();
  const playerOf = (playerId: string) =>
    game.players.find((player) => player.playerId === playerId);
  const namesOf = (holder: TitleHolder) =>
    new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
      holder.playerIds.flatMap((playerId) => {
        const player = playerOf(playerId);
        return player ? nameOf(player) : [];
      }),
    );
  const factOf = (holder: TitleHolder) =>
    t(`results.facts.${title.title}`, valuesOf(game, holder, title));
  // Next to the runner-up, only the figure: «10 de 12», or the reactions or the points.
  const figureOf = (holder: TitleHolder) =>
    holder.of === null
      ? factOf(holder)
      : t('results.runnerUpOf', { count: holder.count, of: holder.of });

  return (
    <section className={styles.titleScreen} aria-labelledby={titleId} data-title={title.title}>
      <p className={styles.titleCount}>
        {t('results.titleCount', { position: position + 1, total })}
      </p>
      <h1 id={titleId} className={styles.titleName}>
        <Icon name={TITLE_ICONS[title.title]} size={18} />
        {t(`results.titles.${title.title}`)}
      </h1>
      <p className={styles.titleMeaning}>{t(`results.meanings.${title.title}`)}</p>
      <ul className={styles.winners}>
        {title.winners.map((holder) => (
          <li key={holder.playerIds.join()} className={styles.winner} data-testid="title-winner">
            <span className={styles.podium}>
              {holder.playerIds.flatMap((playerId) => {
                const player: Player | undefined = playerOf(playerId);
                return player ? (
                  <span key={playerId} className={styles.ring}>
                    <Avatar avatar={player.avatar} size="xxl" />
                  </span>
                ) : (
                  []
                );
              })}
            </span>
            <span className={styles.winnerName}>{namesOf(holder)}</span>
            <span className={styles.fact}>{factOf(holder)}</span>
          </li>
        ))}
      </ul>
      {title.runnersUp.length > 0 && (
        <p className={styles.runnerUp} data-testid="title-runner-up">
          {t('results.runnerUp', {
            position: t('ranking.position', { position: title.winners.length + 1 }),
            names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
              title.runnersUp.map(namesOf),
            ),
            fact: figureOf(title.runnersUp[0]!),
          })}
        </p>
      )}
    </section>
  );
}

/**
 * What the fact of a holder says: how many of how many; for Ojo de halcón, the points and the
 * dilemma they were scored in, by its position; for El Rayo, the seconds on average.
 */
export function valuesOf(
  game: Pick<GameStateDto, 'dilemmas'>,
  holder: TitleHolder,
  { title }: Pick<GameTitle, 'title'>,
): { readonly count: number; readonly of?: number; readonly position?: number } {
  if (title === 'el-rayo') return { count: Math.round(holder.count / 100) / 10 };
  if (title === 'ojo-de-halcon') {
    const position = game.dilemmas.findIndex(({ dilemmaId }) => dilemmaId === holder.dilemmaId);
    return { count: holder.count, position: position + 1 };
  }
  return { count: holder.count, of: holder.of ?? 0 };
}
