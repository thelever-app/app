import type { DailyDilemmaDto, YourLeaguesResponseDto } from '@thelever-app/protocol';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '../components/icon.tsx';
import { deviceLanguage } from '../i18n/i18n.ts';
import { useRoomApi } from '../room/room-api-context.tsx';
import { today } from './device-day.ts';
import { dailyPath, leaguePath, newLeaguePath } from './daily-paths.ts';
import styles from './daily.module.css';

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
          leagues={loaded.leagues.filter(({ ambience }) => ambience === dilemma.ambience)}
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
      <p className={styles.label}>
        <Icon name="howToVote" size={16} />
        {label}
        {dilemma.ambience === 'spicy' && (
          <span className={styles.adults}>
            <Icon name="localFireDepartment" size={14} />
            {t('daily.adults')}
          </span>
        )}
      </p>
      {dilemma.name && <h2 className={styles.name}>{dilemma.name}</h2>}
      <p className={styles.text}>{dilemma.text}</p>
      {dilemma.yours === null ? (
        <Link className={styles.primary} to={dailyPath(dilemma.ambience)}>
          {t('daily.vote')}
        </Link>
      ) : (
        <>
          <p className={styles.voted} data-testid="daily-voted">
            {world?.shown && world.yours
              ? t('daily.thoughtLikeYou', { percentage: world.yours.percentage })
              : t('daily.firstTitle')}
          </p>
          <Link className={styles.secondary} to={dailyPath(dilemma.ambience)}>
            {t('daily.seeResult')}
          </Link>
        </>
      )}
      {leagues.length === 0 ? (
        <Link className={styles.league} to={newLeaguePath(dilemma.ambience)}>
          <Icon name="groups" size={20} />
          {t('daily.playWithMyLeague')}
        </Link>
      ) : (
        <ul className={styles.leagues}>
          {leagues.map((league) => (
            <li key={league.leagueId}>
              <Link
                className={styles.league}
                to={leaguePath(league.leagueId)}
                data-testid="your-league"
              >
                <Icon name="groups" size={20} />
                <span className={styles.leagueText}>
                  <span className={styles.leagueName}>{league.name}</span>
                  <span className={styles.leagueLine}>
                    {league.revealReady
                      ? t('daily.leagues.revealReady')
                      : league.answered
                        ? t('daily.leagues.missing', { count: league.missing })
                        : t('daily.leagues.yourTurn', { count: league.missing })}
                  </span>
                </span>
                <Icon name="chevronRight" size={22} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
