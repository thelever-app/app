import type { LeagueDto, LeagueRankingDto } from '@thelever-app/protocol';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { RankingRow, RankingRows } from '../components/ranking-row.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import type { CardContent } from '../results/card-content.ts';
import { ShareCardSheet } from '../results/share-card-sheet.tsx';
import screen from '../screens/screen.module.css';
import styles from './league.module.css';
import { mentalistOf, nicknameOf } from './league-view.ts';

/** «Del 7 al 13 de diciembre», as the language of the device says a range of days. */
export function datesOf(week: LeagueRankingDto, language: string): string {
  const noonOf = (day: string) => new Date(`${day}T12:00:00Z`);
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).formatRange(noonOf(week.monday), noonOf(week.sunday));
}

/**
 * The week of the league: the Mentalist of the week that has just closed, as a title of a game,
 * with its final ranking and its card to share, and the ranking of the week in progress.
 */
export function LeagueWeek({
  league,
  menu,
  onClose,
}: {
  readonly league: LeagueDto;
  /** The menu of the league, in the header. */
  readonly menu: ReactNode;
  /** Back to the day of the league. */
  readonly onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [sharing, setSharing] = useState(false);
  const mentalist = mentalistOf(league.lastWeek);
  const mentalistMember = league.members.find(({ memberId }) => memberId === mentalist?.playerId);
  const you = (nickname: string) => t('league.you', { nickname });
  const nameOf = (memberId: string) => nicknameOf(league, memberId, you);
  const lastWeekDates = datesOf(league.lastWeek, i18n.language);

  const card: CardContent | undefined = mentalist && {
    eyebrow: t('league.card.eyebrow', { name: league.name, dates: lastWeekDates }),
    headline: nicknameOf(league, mentalist.playerId, (nickname) => nickname) ?? '',
    subline: t('league.week.mentalist'),
    sections: [
      {
        kind: 'ranking',
        label: t('league.card.ranking'),
        lines: league.lastWeek.ranking.flatMap(({ playerId, position, points }) => {
          const name = nicknameOf(league, playerId, (nickname) => nickname);
          return name
            ? [{ position, name, points: t('league.week.points', { count: points }) }]
            : [];
        }),
      },
    ],
    footer: t('league.card.footer'),
  };

  return (
    <div
      className={`${screen.screen} ${screen.fixed}`}
      data-testid="league-week"
      data-league={league.name}
    >
      <ScreenHeader back={onClose} backLabel={t('home.back')} end={menu} />
      <main className={styles.main} tabIndex={0}>
        {mentalist && (
          <section
            className={styles.mentalist}
            aria-labelledby="league-mentalist"
            data-testid="league-mentalist"
            data-member={nicknameOf(league, mentalist.playerId, (nickname) => nickname)}
          >
            <p className={styles.signage}>
              {t('league.card.eyebrow', { name: league.name, dates: lastWeekDates })}
            </p>
            <p className={styles.mentalistTitle}>
              <Icon name="psychology" size={18} />
              {t('league.week.mentalist')}
            </p>
            {mentalistMember && (
              <span className={styles.podium}>
                <span className={styles.ring}>
                  <Avatar avatar={mentalistMember.avatar} size="xxl" />
                </span>
              </span>
            )}
            <h1 id="league-mentalist" className={styles.mentalistName}>
              {nameOf(mentalist.playerId)}
            </h1>
            <p className={styles.fact}>
              {t('league.week.mentalistLine', { count: mentalist.points, dates: lastWeekDates })}
            </p>
          </section>
        )}
        {mentalist && (
          <section className={styles.ranking} aria-labelledby="league-final">
            <h2 id="league-final" className={styles.rankingSubtitle}>
              {t('league.week.final')}
            </h2>
            <Ranking
              league={league}
              week={league.lastWeek}
              labelledBy="league-final"
              testId="league-last-week"
            />
          </section>
        )}
        <section className={styles.ranking} aria-labelledby="league-this-week">
          {mentalist ? (
            <h2 id="league-this-week" className={styles.rankingSubtitle}>
              {t('league.week.title')}
            </h2>
          ) : (
            <h1 id="league-this-week" className={styles.rankingTitle}>
              {t('league.week.title')}
            </h1>
          )}
          <p className={styles.dates}>
            {t('league.week.dates', { dates: datesOf(league.week, i18n.language) })}
          </p>
          <Ranking
            league={league}
            week={league.week}
            labelledBy="league-this-week"
            testId="league-this-week-ranking"
          />
        </section>
      </main>
      {card && (
        <footer className={styles.footer}>
          <button type="button" className={styles.primary} onClick={() => setSharing(true)}>
            <Icon name="iosShare" size={20} />
            {t('league.week.share')}
          </button>
        </footer>
      )}
      {card && (
        <ShareCardSheet
          open={sharing}
          onOpenChange={setSharing}
          title={t('league.card.title')}
          content={card}
          fileName="thelever-mentalist.png"
        />
      )}
    </div>
  );
}

/** A ranking of a week, the Mentalist marked. */
function Ranking({
  league,
  week,
  labelledBy,
  testId,
}: {
  readonly league: LeagueDto;
  readonly week: LeagueRankingDto;
  readonly labelledBy: string;
  readonly testId: string;
}) {
  const { t } = useTranslation();
  const lines = week.ranking.flatMap((line) => {
    const member = league.members.find(({ memberId }) => memberId === line.playerId);
    return member ? [{ ...line, member }] : [];
  });
  return (
    <div data-testid={testId}>
      <RankingRows labelledBy={labelledBy}>
        {lines.map(({ playerId, position, points, mentalist, member }) => (
          <RankingRow
            key={playerId}
            position={position}
            avatar={member.avatar}
            name={
              playerId === league.youId
                ? t('league.you', { nickname: member.nickname })
                : member.nickname
            }
            points={points}
            self={playerId === league.youId}
            badges={
              mentalist
                ? [
                    {
                      key: 'mentalist',
                      icon: 'psychology',
                      label: t('league.week.mentalist'),
                      tone: 'ink',
                    },
                  ]
                : []
            }
          />
        ))}
      </RankingRows>
    </div>
  );
}
