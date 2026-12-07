import type { DailyDilemmaDto, YourLeaguesResponseDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '../components/icon.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { today } from './device-day.ts';
import { dailyPath, leaguePath, newLeaguePath } from './daily-paths.ts';
import styles from './daily-dilemmas.module.css';

type YourLeague = YourLeaguesResponseDto['leagues'][number];

interface Loaded {
  readonly dilemmas: readonly DailyDilemmaDto[];
  readonly leagues: readonly YourLeague[];
}

/**
 * The daily dilemmas of the day of the device on the home: the classic one and, from 18, the spicy
 * one, each with its vote and «Jugarlo con mi liga», and the state of the leagues of its ambience.
 * It asks again each time the app comes back to the screen; if it cannot, it shows nothing.
 */
export function DailyDilemmas() {
  const api = useRoomApi();
  const { t, i18n } = useTranslation();
  const language = deviceLanguage(i18n);
  const [loaded, setLoaded] = useState<Loaded>();

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      void Promise.all([api.dailyDilemmas(today(), language), api.yourLeagues()]).then(
        ([dilemmas, leagues]) => {
          if (active) setLoaded({ dilemmas, leagues });
        },
        () => undefined,
      );
    };
    load();
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', load);
    };
  }, [api, language]);

  if (!loaded || loaded.dilemmas.length === 0) return null;
  const both = loaded.dilemmas.length > 1;

  return (
    <section aria-label={t('daily.title')} className={styles.section}>
      {loaded.dilemmas.map((dilemma) => (
        <DailyCard
          key={dilemma.ambience}
          dilemma={dilemma}
          label={both ? t(`daily.labels.${dilemma.ambience}`) : t('daily.title')}
          leagues={loaded.leagues.filter(({ dailyDilemmas }) =>
            dailyDilemmas.includes(dilemma.ambience),
          )}
        />
      ))}
    </section>
  );
}

function DailyCard({
  dilemma,
  label,
  leagues,
}: {
  readonly dilemma: DailyDilemmaDto;
  readonly label: string;
  readonly leagues: readonly YourLeague[];
}) {
  const { t } = useTranslation();
  const world = dilemma.yours?.world;
  return (
    <article
      className={styles.card}
      data-testid="daily-dilemma"
      data-ambience={dilemma.ambience}
      data-voted={dilemma.yours !== null}
    >
      <h2 className={styles.label}>
        <Icon name="today" size={16} />
        {label}
        {dilemma.ambience === 'spicy' && (
          <span className={styles.adults}>
            <Icon name="localFireDepartment" size={15} />
            {t('daily.adults')}
          </span>
        )}
      </h2>
      <p className={styles.question}>{dilemma.text}</p>
      {dilemma.yours === null ? (
        <Link className={styles.outline} to={dailyPath(dilemma.ambience)}>
          {t('daily.vote')}
        </Link>
      ) : (
        <div className={styles.voted}>
          {world?.shown && world.yours ? (
            <>
              <p className={styles.same} data-testid="daily-voted">
                <Trans
                  i18nKey="daily.thoughtLikeYouAnswers"
                  values={{ percentage: world.yours.percentage }}
                  count={world.answers}
                  components={{ strong: <strong /> }}
                />
              </p>
              <span aria-hidden="true" className={styles.meter}>
                <span style={{ width: `${world.yours.percentage}%` }} />
              </span>
            </>
          ) : (
            <p className={styles.same} data-testid="daily-voted">
              {t('daily.firstTitle')}
            </p>
          )}
          <Link className={styles.textLink} to={dailyPath(dilemma.ambience)}>
            {t('daily.seeResult')}
          </Link>
        </div>
      )}
      {leagues.length === 0 ? (
        <Link className={styles.outline} to={newLeaguePath(dilemma.ambience)}>
          <Icon name="groups" size={20} />
          {t('daily.playWithMyLeague')}
        </Link>
      ) : (
        <ul className={styles.leagues}>
          {leagues.map((league) => (
            <li key={league.leagueId}>
              <YourLeagueRow league={league} ambience={dilemma.ambience} />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/**
 * A league that plays the daily dilemma: «Te toca responder», with a thicker ring, while the device
 * has not answered it, which closes at midnight; once answered, who is still to predict, or how many
 * are still to answer while the reveal fills in, or its place in the week once everyone answered.
 */
function YourLeagueRow({
  league,
  ambience,
}: {
  readonly league: YourLeague;
  readonly ambience: DailyDilemmaDto['ambience'];
}) {
  const { t, i18n } = useTranslation();
  const today = league.today.find((each) => each.ambience === ambience);
  const yourTurn = today !== undefined && !today.answered;
  const toPredict = today?.answered ? today.toPredict : [];
  const complete = today?.answered === true && today.missing === 0;
  return (
    <Link
      className={styles.league}
      to={leaguePath(league.leagueId, ambience)}
      data-testid="your-league"
      data-your-turn={yourTurn}
    >
      <span aria-hidden="true" className={styles.leagueIcon}>
        <Icon name="groups" size={22} />
      </span>
      <span className={styles.leagueText}>
        <span className={styles.leagueTitle}>
          <span className={styles.leagueName}>{league.name}</span>
          {yourTurn && <span className={styles.turnBadge}>{t('daily.leagues.yourTurn')}</span>}
          {toPredict.length > 0 && (
            <span className={styles.turnBadge}>
              {t('daily.leagues.toPredict', {
                names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
                  toPredict,
                ),
              })}
            </span>
          )}
          {complete && toPredict.length === 0 && (
            <span className={styles.revealBadge}>{t('daily.leagues.revealReady')}</span>
          )}
        </span>
        <span className={styles.leagueLine}>
          {complete
            ? t(league.week.closed ? 'daily.leagues.lastWeek' : 'daily.leagues.week', {
                position: league.week.position,
                count: league.week.points,
              })
            : today?.answered
              ? t('daily.leagues.inProgress', { count: today.missing })
              : t('daily.leagues.missing', { count: today?.missing ?? 0 })}
        </span>
      </span>
      <Icon name="chevronRight" size={22} />
    </Link>
  );
}
