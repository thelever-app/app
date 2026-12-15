import type { DailyAmbienceDto, WorldRankingResponseDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '../components/icon.tsx';
import { useRoomApi } from '../room/room-api-context.tsx';
import { worldRankingPath } from './daily-paths.ts';
import styles from './world-ranking-row.module.css';

/**
 * «Clasificación mundial» under the result of a daily dilemma: where the device stands this week
 * and, if it predicted the world, that the points of today count when the day ends. Nothing while
 * it loads or if it cannot.
 */
export function WorldRankingRow({
  day,
  ambience,
  predicted,
}: {
  readonly day: string;
  readonly ambience: DailyAmbienceDto;
  /** Whether the vote of today has its prediction of the world, which gives world points. */
  readonly predicted: boolean;
}) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const [ranking, setRanking] = useState<WorldRankingResponseDto>();

  useEffect(() => {
    let active = true;
    api.worldRanking(day, ambience).then(
      (loaded) => active && setRanking(loaded),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [api, day, ambience]);

  if (!ranking) return null;
  const { mine } = ranking;
  return (
    <Link className={styles.row} to={worldRankingPath(ambience)} data-testid="daily-world-ranking">
      <span aria-hidden="true" className={styles.icon}>
        <Icon name="publicFilled" size={22} />
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{t('worldRanking.title')}</span>
        <span className={styles.line}>
          {mine
            ? t('worldRanking.rank', {
                position: mine.place,
                players: ranking.players,
                count: mine.points,
              })
            : t('worldRanking.noRank')}
        </span>
        {predicted && (
          <span className={styles.pending} data-testid="daily-world-ranking-pending">
            {ranking.today === null
              ? t('worldRanking.pending')
              : t('worldRanking.today', { count: ranking.today })}
          </span>
        )}
      </span>
      <Icon name="chevronRight" size={22} />
    </Link>
  );
}
