import type { DailyDilemmaDto, YourLeaguesResponseDto } from '@thelever-app/protocol';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '../components/icon.tsx';
import rows from '../screens/home-rows.module.css';
import { leaguePath } from './daily-paths.ts';

type YourLeague = YourLeaguesResponseDto['leagues'][number];
type DailyAmbience = DailyDilemmaDto['ambience'];
type Today = YourLeague['today'][number];

/**
 * A league of the device, in one row: at one of its daily dilemmas, as on the result of that
 * dilemma, where it opens at that dilemma, or for its whole day, as on the home, where a league
 * that plays both says what is missing in either and it opens at its home. While the device rests
 * in it, the row says so and asks for nothing.
 */
export function YourLeagueRow({
  league,
  at,
}: {
  readonly league: YourLeague;
  /** The daily dilemma to show the league at; none, its whole day. */
  readonly at?: DailyAmbience | undefined;
}) {
  const { t, i18n } = useTranslation();
  const plays = at ? [at] : league.dailyDilemmas;
  const today = plays.flatMap((ambience) =>
    league.today.filter((each) => each.ambience === ambience),
  );
  const toAnswer = today.filter(({ answered }) => !answered);
  const toPredict = [...new Set(today.flatMap((each) => (each.answered ? each.toPredict : [])))];
  const complete =
    today.length > 0 && today.every(({ answered, missing }) => answered && missing === 0);
  const opens =
    (
      toAnswer[0] ??
      today.find((each) => each.answered && each.toPredict.length > 0) ??
      today.find(({ missing }) => missing > 0) ??
      today[0]
    )?.ambience ?? plays[0]!;
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(toPredict);
  const playsLine = t(
    `daily.leagues.plays.${league.dailyDilemmas.length > 1 ? 'both' : league.dailyDilemmas[0]!}`,
  );
  const { resting } = league;
  const state = resting ? 'resting' : stateOf(today, toAnswer, toPredict, complete);
  const line = {
    resting: t('daily.leagues.resting'),
    toPredict: t('daily.leagues.alsoPlays', { names, count: toPredict.length }),
    complete: t(league.week.closed ? 'daily.leagues.lastWeek' : 'daily.leagues.week', {
      position: league.week.position,
    }),
    left: t(`daily.leagues.left.${toAnswer[0]?.ambience ?? 'classic'}`),
    revealing: t('daily.leagues.revealing'),
    count: one(today)?.answered
      ? t('daily.leagues.inProgress', { count: one(today)?.missing ?? 0 })
      : t('daily.leagues.missing', { count: one(today)?.missing ?? 0 }),
    none: undefined,
  }[state];
  return (
    <Link
      className={rows.row}
      to={leaguePath(league.leagueId, at && opens)}
      data-testid="your-league"
      data-ambience={opens}
      data-plays={league.dailyDilemmas.join(' ')}
      data-to-answer={toAnswer.map(({ ambience }) => ambience).join(' ')}
      data-your-turn={!resting && toAnswer.length > 0}
      data-asks={!resting && (toAnswer.length > 0 || toPredict.length > 0)}
      data-resting={resting}
    >
      <span aria-hidden="true" className={rows.picture}>
        <Icon name="trophy" size={22} />
      </span>
      <span className={rows.text}>
        <span className={rows.top}>
          <span className={rows.title}>{league.name}</span>
          {resting ? undefined : toAnswer.length > 0 ? (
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
        <span className={rows.line}>
          {line === undefined ? playsLine : `${playsLine} · ${line}`}
        </span>
      </span>
      <Icon name="chevronRight" size={22} />
    </Link>
  );
}

/** The daily dilemma of the day shown, when it is only one: its counts can be told. */
function one(today: readonly Today[]): Today | undefined {
  return today.length === 1 ? today[0] : undefined;
}

/**
 * What the line says after which dilemmas the league plays. At one daily dilemma, how many are
 * missing; over two, which one is still to answer, or that the reveal is filling in, without counts
 * that would belong to one of them; with no day open yet, nothing.
 */
function stateOf(
  today: readonly Today[],
  toAnswer: readonly Today[],
  toPredict: readonly string[],
  complete: boolean,
): 'toPredict' | 'complete' | 'left' | 'revealing' | 'count' | 'none' {
  if (toAnswer.length === 0 && toPredict.length > 0) return 'toPredict';
  if (complete) return 'complete';
  if (today.length === 0) return 'none';
  if (today.length === 1) return 'count';
  if (toAnswer.length === today.length) return 'none';
  if (toAnswer.length > 0) return 'left';
  return 'revealing';
}
