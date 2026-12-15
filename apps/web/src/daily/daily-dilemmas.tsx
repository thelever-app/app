import type {
  DailyDilemmaDto,
  WorldRankingResponseDto,
  YourLeaguesResponseDto,
} from '@thelever-app/protocol';
import { useEffect, useId, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { AdultsBadge } from '../components/adults-badge.tsx';
import { Icon } from '../components/icon.tsx';
import { percentOf } from '../i18n/format.ts';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import rows from '../screens/home-rows.module.css';
import { today } from './device-day.ts';
import { dailyPath, newLeaguePath, worldRankingPath } from './daily-paths.ts';
import styles from './daily-dilemmas.module.css';
import { YourLeagueRow } from './your-league-row.tsx';

type YourLeague = YourLeaguesResponseDto['leagues'][number];
type DailyAmbience = DailyDilemmaDto['ambience'];

type Dilemmas =
  | { readonly status: 'loading' }
  | { readonly status: 'loaded'; readonly dilemmas: readonly DailyDilemmaDto[] }
  | { readonly status: 'failed' };

/**
 * «Dilema del día» on the home: one card with today's daily dilemma of the device, the classic one
 * and, from 18, the spicy one behind a tab; its vote, or how much of the world voted alike. Below
 * it, «Tus ligas», which load on their own, so they show also without a daily dilemma or when it
 * cannot be asked for: each in one row for its whole day, whatever the tab. The card also says where
 * the device stands in the world ranking of the tab this week, voted or not.
 */
export function DailyDilemmas() {
  const api = useRoomApi();
  const { t, i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const titleId = useId();
  const leaguesId = useId();
  const [dilemmas, setDilemmas] = useState<Dilemmas>({ status: 'loading' });
  // Undefined while they are asked for the first time.
  const [leagues, setLeagues] = useState<readonly YourLeague[] | undefined>(undefined);
  const [tab, setTab] = useState<DailyAmbience>('classic');

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      void api.dailyDilemmas(today(), language).then(
        (loaded) => active && setDilemmas({ status: 'loaded', dilemmas: loaded }),
        // What was shown stays when asking again fails.
        () =>
          active &&
          setDilemmas((shown) => (shown.status === 'loaded' ? shown : { status: 'failed' })),
      );
      void api.yourLeagues().then(
        (loaded) => active && setLeagues(loaded),
        // What was shown stays when asking again fails; none, if it was the first time.
        () => active && setLeagues((shown) => shown ?? []),
      );
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', load);
    };
  }, [api, language]);

  const todays = dilemmas.status === 'loaded' ? dilemmas.dilemmas : [];
  const shown = todays.find(({ ambience }) => ambience === tab) ?? todays[0];
  const ambience = shown?.ambience ?? tab;

  return (
    <section aria-labelledby={titleId} className={styles.block} aria-busy={leagues === undefined}>
      <h2 id={titleId} className={styles.title}>
        {t('daily.title')}
      </h2>
      {shown ? (
        <DailyCard dilemma={shown} tabs={todays.length > 1 ? todays : []} onTab={setTab} />
      ) : (
        <div className={styles.card} aria-busy={dilemmas.status === 'loading'}>
          {dilemmas.status === 'loaded' && <p className={styles.note}>{t('daily.none')}</p>}
          {dilemmas.status === 'failed' && (
            <p className={styles.note} role="alert">
              {t('roomErrors.unknown')}
            </p>
          )}
        </div>
      )}
      <h3 id={leaguesId} className={rows.label}>
        {t('daily.yourLeagues')}
      </h3>
      {leagues !== undefined && leagues.length > 0 && (
        <ul className={rows.rows} aria-labelledby={leaguesId}>
          {leagues.map((league) => (
            <li key={league.leagueId}>
              <YourLeagueRow league={league} />
            </li>
          ))}
        </ul>
      )}
      <Link className={styles.createLeague} to={newLeaguePath(ambience)}>
        <Icon name="add" size={20} />
        {t('daily.createLeague')}
      </Link>
    </section>
  );
}

/**
 * The card of the daily dilemma of the tab: the tabs, if there are two, its question, its vote and
 * the world ranking of its ambience.
 */
function DailyCard({
  dilemma,
  tabs,
  onTab,
}: {
  readonly dilemma: DailyDilemmaDto;
  /** Today's daily dilemmas, when there is more than one. */
  readonly tabs: readonly DailyDilemmaDto[];
  readonly onTab: (ambience: DailyAmbience) => void;
}) {
  const { t, i18n } = useTranslation();
  const panelId = useId();
  const world = dilemma.yours?.world;
  return (
    <div
      className={styles.card}
      data-testid="daily-dilemma"
      data-ambience={dilemma.ambience}
      data-voted={dilemma.yours !== null}
    >
      {tabs.length > 0 && (
        <div role="tablist" aria-label={t('daily.tabs.label')} className={styles.tabs}>
          {tabs.map(({ ambience }) => (
            <button
              key={ambience}
              type="button"
              role="tab"
              className={styles.tab}
              aria-selected={ambience === dilemma.ambience}
              aria-controls={panelId}
              data-ambience={ambience}
              onClick={() => onTab(ambience)}
            >
              {t(`daily.tabs.${ambience}`)}
              {ambience === 'spicy' && <AdultsBadge />}
            </button>
          ))}
        </div>
      )}
      <div id={panelId} role={tabs.length > 0 ? 'tabpanel' : undefined} className={styles.panel}>
        <p className={styles.question}>{dilemma.text}</p>
        {dilemma.yours === null ? (
          <Link className={styles.vote} to={dailyPath(dilemma.ambience)}>
            {t('daily.vote')}
          </Link>
        ) : (
          <Link className={styles.voted} to={dailyPath(dilemma.ambience)} data-testid="daily-voted">
            <Icon name="public" size={22} />
            <span className={styles.votedText}>
              {world?.shown && world.yours ? (
                <Trans
                  i18nKey="daily.worldLikeYou"
                  values={{ percent: percentOf(world.yours.percentage, i18n.language) }}
                  components={{ strong: <strong /> }}
                />
              ) : (
                t('world.fewTitle')
              )}
            </span>
            <Icon name="chevronRight" size={22} />
          </Link>
        )}
        <CardWorldRanking ambience={dilemma.ambience} />
      </div>
    </div>
  );
}

type Arrived = { readonly ambience: DailyAmbience; readonly ranking: WorldRankingResponseDto };

/**
 * «Clasificación mundial» at the foot of the card: the place and points of the week in the ranking of
 * that ambience, which opens it. Nothing while it loads or if it cannot.
 */
function CardWorldRanking({ ambience }: { readonly ambience: DailyAmbience }) {
  const { t } = useTranslation();
  const api = useRoomApi();
  const [arrived, setArrived] = useState<Arrived>();

  // Asked again whenever the app comes back, as the card is: the day or the points may have changed.
  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      api.worldRanking(today(), ambience).then(
        (ranking) => active && setArrived({ ambience, ranking }),
        () => undefined,
      );
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', load);
    };
  }, [api, ambience]);

  // What arrived for the other tab is not shown while this one's is on its way.
  const ranking = arrived?.ambience === ambience ? arrived.ranking : undefined;
  if (!ranking) return null;
  const { mine } = ranking;
  return (
    <Link
      className={styles.worldRanking}
      to={worldRankingPath(ambience)}
      data-testid="home-world-ranking"
    >
      <Icon name="leaderboard" size={22} />
      <span className={styles.worldRankingText}>
        <span className={styles.worldRankingTitle}>{t('worldRanking.title')}</span>
        <span className={styles.worldRankingLine}>
          {mine
            ? t('worldRanking.rank', {
                position: mine.place,
                players: ranking.players,
                count: mine.points,
              })
            : t('worldRanking.noRank')}
        </span>
      </span>
      <Icon name="chevronRight" size={22} />
    </Link>
  );
}
