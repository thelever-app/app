import type { LeagueAmbienceDto, LeagueDto, LeagueRevealDto } from '@thelever-app/protocol';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import type { Shared } from '../game/game-menu.tsx';
import screen from '../screens/screen.module.css';
import styles from './league-home.module.css';
import { answeredAmong, cardOf, mentalistOf, nicknameOf, type Today } from './league-view.ts';
import { datesOf, MentalistCardSheet, useMentalistCard, WeekRanking } from './league-week.tsx';

type Member = LeagueDto['members'][number];

/** Where the home of the league leads: today's daily dilemma, predicting on it, or yesterday's. */
export type LeagueDestination = 'today' | 'predict' | 'yesterday';

interface LeagueHomeProps {
  readonly league: LeagueDto;
  /** The menu of the league, in the header. */
  readonly menu: ReactNode;
  /** Back to the home of the app. */
  readonly onHome: () => void;
  /** Who is in the league and who has answered today. */
  readonly onMembers: () => void;
  readonly onOpen: (ambience: LeagueAmbienceDto, destination: LeagueDestination) => void;
  /** «Avisar a la liga» on a daily dilemma answered that someone is still to answer. */
  readonly onTell: (today: Today) => Promise<Shared>;
  /** The final ranking of the week that has just closed. */
  readonly onLastWeek: () => void;
}

/**
 * The home of the league, where it opens and where every step comes back: its members, that the
 * member rests, while they do, each daily dilemma of today with where it stands and what to do with
 * it, the reveals of yesterday, the ranking of the week and, only on Monday, the Mentalist of the
 * week that has just closed.
 */
export function LeagueHome({
  league,
  menu,
  onHome,
  onMembers,
  onOpen,
  onTell,
  onLastWeek,
}: LeagueHomeProps) {
  const { t, i18n } = useTranslation();
  const [sharing, setSharing] = useState(false);
  const card = useMentalistCard(league);
  const monday = league.lastWeek.justClosed;
  const yesterday = league.previous[0]?.day;
  return (
    <div
      className={`${screen.screen} ${screen.fixed}`}
      data-testid="league-home"
      data-league={league.name}
    >
      <ScreenHeader back={onHome} backLabel={t('gameMenu.home')} title={league.name} end={menu} />
      <main className={styles.main} tabIndex={0}>
        <button
          type="button"
          className={styles.membersRow}
          onClick={onMembers}
          data-testid="league-members-row"
        >
          <span aria-hidden="true" className={styles.faces}>
            {league.members.slice(0, 5).map(({ memberId, avatar, nickname }) => (
              <Avatar key={memberId} avatar={avatar} size="sm" name={nickname} />
            ))}
          </span>
          <span className={styles.rowText}>
            <span className={styles.rowTitle}>
              {t('league.home.members', { count: league.members.length })}
            </span>
            <span className={styles.rowLine}>{t('league.home.whoAnswered')}</span>
          </span>
          <Icon name="chevronRight" size={22} />
        </button>

        {monday && card && (
          <Mentalist league={league} onShare={() => setSharing(true)} onFinal={onLastWeek} />
        )}

        {league.members.find(({ memberId }) => memberId === league.youId)?.resting && (
          <div role="status" className={styles.resting} data-testid="league-resting">
            <Icon name="bedtimeFilled" size={24} />
            <span className={styles.restingText}>
              <span className={styles.restingTitle}>{t('league.resting.title')}</span>
              <span className={styles.restingLine}>{t('league.resting.text')}</span>
            </span>
          </div>
        )}

        <section className={styles.section} aria-labelledby="league-home-today">
          <h2 id="league-home-today" className={styles.heading}>
            {t('league.home.today')}
          </h2>
          {league.today.map((today) => (
            <TodayCard
              key={today.ambience}
              league={league}
              today={today}
              onOpen={(destination) => onOpen(today.ambience, destination)}
              onTell={() => onTell(today)}
            />
          ))}
          {league.today.length === 0 && (
            <p className={styles.none} data-testid="league-no-dilemma">
              {t('daily.none')}
            </p>
          )}
        </section>

        {yesterday !== undefined && (
          <section className={styles.section} aria-labelledby="league-home-yesterday">
            <div className={styles.headingRow}>
              <h2 id="league-home-yesterday" className={styles.heading}>
                {t('league.home.yesterday')}
              </h2>
              <span className={styles.headingNote}>{dayOf(yesterday, i18n.language)}</span>
            </div>
            <ul className={styles.rows}>
              {league.previous.map((reveal) => (
                <li key={reveal.ambience}>
                  <YesterdayRow
                    league={league}
                    reveal={reveal}
                    onOpen={() => onOpen(reveal.ambience, 'yesterday')}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={styles.section} aria-labelledby="league-home-week">
          <h2 id="league-home-week" className={styles.heading}>
            {t('league.home.thisWeek')}
          </h2>
          <p className={styles.dates}>
            {t(monday ? 'league.home.weekStarts' : 'league.week.dates', {
              dates: datesOf(league.week, i18n.language),
            })}
          </p>
          <WeekRanking
            league={league}
            week={league.week}
            labelledBy="league-home-week"
            testId="league-this-week-ranking"
          />
        </section>
      </main>
      {card && <MentalistCardSheet card={card} open={sharing} onOpenChange={setSharing} />}
    </div>
  );
}

/** The Mentalist of the week that has just closed, on Monday: to share it, or see the final ranking. */
function Mentalist({
  league,
  onShare,
  onFinal,
}: {
  readonly league: LeagueDto;
  readonly onShare: () => void;
  readonly onFinal: () => void;
}) {
  const { t, i18n } = useTranslation();
  const mentalist = mentalistOf(league.lastWeek);
  if (!mentalist) return null;
  const member = league.members.find(({ memberId }) => memberId === mentalist.playerId);
  const nickname = nicknameOf(league, mentalist.playerId, (name) => name);
  return (
    <section
      className={styles.mentalist}
      aria-labelledby="league-home-mentalist"
      data-testid="league-mentalist"
      data-member={nickname}
    >
      <div className={styles.mentalistHead}>
        {member && (
          <span className={styles.mentalistFace}>
            <Avatar avatar={member.avatar} size="lg" />
          </span>
        )}
        <div className={styles.mentalistText}>
          <span className={styles.mentalistBadge}>
            <Icon name="psychology" size={14} />
            {t('league.week.mentalist')}
          </span>
          <p id="league-home-mentalist" className={styles.mentalistName}>
            {nicknameOf(league, mentalist.playerId, (name) => t('league.you', { nickname: name }))}
          </p>
          <p className={styles.mentalistLine}>
            {t('league.home.mentalistPoints', {
              count: mentalist.points,
              dates: datesOf(league.lastWeek, i18n.language),
            })}
          </p>
        </div>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.onInkPrimary} onClick={onShare}>
          <Icon name="iosShare" size={20} />
          {t('league.week.share')}
        </button>
        <button type="button" className={styles.onInkSecondary} onClick={onFinal}>
          {t('league.home.finalRanking')}
        </button>
      </div>
    </section>
  );
}

/** A daily dilemma of today: its name, where it stands and what to do with it. */
function TodayCard({
  league,
  today,
  onOpen,
  onTell,
}: {
  readonly league: LeagueDto;
  readonly today: Today;
  readonly onOpen: (destination: LeagueDestination) => void;
  readonly onTell: () => Promise<Shared>;
}) {
  const { t, i18n } = useTranslation();
  const card = cardOf(today);
  const membersOf = (memberIds: readonly string[]) =>
    memberIds.flatMap(
      (memberId) => league.members.find((member) => member.memberId === memberId) ?? [],
    );
  const open = !today.reveal?.final;
  const missing =
    card === 'reveal' && open
      ? membersOf(today.missing.filter((memberId) => memberId !== league.youId))
      : [];
  const newcomers = card === 'predict' ? membersOf(today.toPredict) : [];
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
    newcomers.map(({ nickname }) => nickname),
  );
  const status =
    card === 'answer'
      ? t('league.home.closesAtMidnight')
      : open
        ? t('league.reveal.stageOpen')
        : t('league.reveal.stage');
  const name = t(`league.dailyDilemmas.${today.ambience}.name`);
  return (
    <article
      className={styles.card}
      aria-label={name}
      data-testid="league-today"
      data-ambience={today.ambience}
      data-card={card}
      data-asks={card !== 'reveal'}
    >
      <div className={styles.cardTop}>
        <span className={styles.chip} data-ambience={today.ambience}>
          {today.ambience === 'spicy' && <Icon name="localFireDepartment" size={15} />}
          {name}
        </span>
        <span className={styles.status}>{status}</span>
      </div>
      <h3 className={styles.question}>{today.reading.text}</h3>
      {missing.length > 0 && (
        <div className={styles.pending}>
          <span className={styles.pendingLabel}>{t('league.reveal.missing')}</span>
          <ul className={styles.pendingList}>
            {missing.map(({ memberId, nickname }) => (
              <li key={memberId} className={styles.pendingMember} data-member={nickname}>
                {nickname}
              </li>
            ))}
          </ul>
        </div>
      )}
      {newcomers.length > 0 && <Newcomers members={newcomers} today={today} />}
      <div className={styles.actions}>
        {card === 'answer' && (
          <button type="button" className={styles.primary} onClick={() => onOpen('today')}>
            {t('league.home.answer')}
          </button>
        )}
        {card === 'predict' && (
          <button type="button" className={styles.primary} onClick={() => onOpen('predict')}>
            {t('league.newcomers.predict', { names, count: newcomers.length })}
          </button>
        )}
        {card === 'reveal' && (
          <button type="button" className={styles.primary} onClick={() => onOpen('today')}>
            {t('league.home.seeReveal')}
          </button>
        )}
        {card === 'predict' && (
          <button type="button" className={styles.secondary} onClick={() => onOpen('today')}>
            {t('league.home.seeReveal')}
          </button>
        )}
        {missing.length > 0 && (
          <button type="button" className={styles.secondary} onClick={() => void onTell()}>
            <Icon name="iosShare" size={20} />
            {t('league.menu.tell')}
          </button>
        )}
      </div>
    </article>
  );
}

/** «Pablo ha entrado en la liga», on the daily dilemma whose reveal waits for predicting them. */
function Newcomers({
  members,
  today,
}: {
  readonly members: readonly Member[];
  readonly today: Today;
}) {
  const { t, i18n } = useTranslation();
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
    members.map(({ nickname }) => nickname),
  );
  const count = members.length;
  const answered = answeredAmong(
    today,
    members.map(({ memberId }) => memberId),
  );
  return (
    <div
      className={styles.newcomer}
      data-testid="league-newcomers"
      data-members={members.map(({ nickname }) => nickname).join(',')}
    >
      <span className={styles.newcomerFaces}>
        {members.slice(0, 3).map((member) => (
          <Avatar key={member.memberId} avatar={member.avatar} size="sm" name={member.nickname} />
        ))}
      </span>
      <span className={styles.newcomerText}>
        <span className={styles.newcomerTitle}>
          {t('league.newcomers.title', { names, count })}
        </span>
        <span className={styles.newcomerLine}>
          {answered === 'all'
            ? t('league.newcomers.answered', { count })
            : answered === 'some'
              ? t('league.newcomers.someAnswered')
              : t('league.newcomers.toAnswer', { count })}
        </span>
      </span>
    </div>
  );
}

/** A reveal of yesterday: its dilemma, which daily dilemma it was and the points of the member. */
function YesterdayRow({
  league,
  reveal,
  onOpen,
}: {
  readonly league: LeagueDto;
  readonly reveal: LeagueRevealDto;
  readonly onOpen: () => void;
}) {
  const { t } = useTranslation();
  const yours = reveal.points.find(({ memberId }) => memberId === league.youId);
  return (
    <button
      type="button"
      className={styles.row}
      onClick={onOpen}
      data-testid="league-yesterday"
      data-ambience={reveal.ambience}
    >
      <span className={styles.rowText}>
        <span className={styles.rowTitle}>{reveal.reading.text}</span>
        <span className={styles.rowLine}>
          {t('league.home.yesterdayRow', {
            name: t(`league.dailyDilemmas.${reveal.ambience}.name`),
          })}
        </span>
      </span>
      {yours && (
        <span className={styles.points}>{t('league.week.points', { count: yours.points })}</span>
      )}
      <Icon name="chevronRight" size={22} />
    </button>
  );
}

/** «Miércoles, 9 de diciembre», as the language of the device says a day. */
function dayOf(day: string, language: string): string {
  const said = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`));
  return said.charAt(0).toLocaleUpperCase(language) + said.slice(1);
}
