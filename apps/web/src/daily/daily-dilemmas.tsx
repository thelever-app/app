import type { DailyDilemmaDto, YourLeaguesResponseDto } from '@thelever-app/protocol';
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
import { dailyPath, leaguePath, newLeaguePath } from './daily-paths.ts';
import styles from './daily-dilemmas.module.css';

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
 * cannot be asked for: each row shows the daily dilemma of the tab, if the league plays it.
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
              <YourLeagueRow
                league={league}
                ambience={
                  league.dailyDilemmas.includes(ambience) ? ambience : league.dailyDilemmas[0]!
                }
              />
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

/** The card of the daily dilemma of the tab: the tabs, if there are two, its question and its vote. */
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
      </div>
    </div>
  );
}

/**
 * A league, at one of its daily dilemmas: «Te toca responder», with a thicker ring, while the device
 * has not answered it, which closes at midnight; once answered, who came in and is still to
 * predict, or how many are still to answer while the reveal fills in, or its place in the week once
 * everyone answered. Its line starts with which daily dilemmas it plays.
 */
function YourLeagueRow({
  league,
  ambience,
}: {
  readonly league: YourLeague;
  readonly ambience: DailyAmbience;
}) {
  const { t, i18n } = useTranslation();
  const today = league.today.find((each) => each.ambience === ambience);
  const yourTurn = today !== undefined && !today.answered;
  const toPredict = today?.answered ? today.toPredict : [];
  const complete = today?.answered === true && today.missing === 0;
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(toPredict);
  const plays = t(
    `daily.leagues.plays.${league.dailyDilemmas.length > 1 ? 'both' : league.dailyDilemmas[0]!}`,
  );
  const state =
    toPredict.length > 0
      ? t('daily.leagues.joined', { names, count: toPredict.length })
      : complete
        ? t(league.week.closed ? 'daily.leagues.lastWeek' : 'daily.leagues.week', {
            position: league.week.position,
          })
        : today?.answered
          ? t('daily.leagues.inProgress', { count: today.missing })
          : t('daily.leagues.missing', { count: today?.missing ?? 0 });
  return (
    <Link
      className={rows.row}
      to={leaguePath(league.leagueId, ambience)}
      data-testid="your-league"
      data-ambience={ambience}
      data-your-turn={yourTurn}
      data-asks={yourTurn || toPredict.length > 0}
    >
      <span aria-hidden="true" className={rows.picture}>
        <Icon name="trophy" size={22} />
      </span>
      <span className={rows.text}>
        <span className={rows.top}>
          <span className={rows.title}>{league.name}</span>
          {yourTurn ? (
            <span className={rows.badge}>{t('daily.leagues.yourTurn')}</span>
          ) : toPredict.length > 0 ? (
            <span className={rows.badge}>{t('daily.leagues.toPredict', { names })}</span>
          ) : (
            complete && (
              <span className={rows.badge} data-tone="ink">
                {t('daily.leagues.revealReady')}
              </span>
            )
          )}
        </span>
        <span className={rows.line}>{`${plays} · ${state}`}</span>
      </span>
      <Icon name="chevronRight" size={22} />
    </Link>
  );
}
