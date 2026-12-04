import type { LeagueDto, LeagueRankingDto } from '@thelever-app/protocol';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import styles from '../daily/daily.module.css';
import type { CardContent } from '../results/card-content.ts';
import { ShareCardSheet } from '../results/share-card-sheet.tsx';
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
 * The week of the league: the Mentalist of the week that has just closed, with its final ranking
 * and its card to share, and the ranking of the week in progress.
 */
export function LeagueWeek({ league }: { readonly league: LeagueDto }) {
  const { t, i18n } = useTranslation();
  const [sharing, setSharing] = useState(false);
  const mentalist = mentalistOf(league.lastWeek);
  const you = (nickname: string) => t('league.you', { nickname });
  const nameOf = (memberId: string) => nicknameOf(league, memberId, you);

  const card: CardContent | undefined = mentalist && {
    eyebrow: t('league.card.eyebrow', {
      name: league.name,
      dates: datesOf(league.lastWeek, i18n.language),
    }),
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
    <main className={styles.main} data-testid="league-week">
      {mentalist && (
        <section
          className={styles.card}
          data-testid="league-mentalist"
          data-member={nicknameOf(league, mentalist.playerId, (nickname) => nickname)}
        >
          <p className={styles.label}>
            <Icon name="psychology" size={16} />
            {t('league.week.closed')}
          </p>
          <h1 className={styles.heading}>{t('league.week.mentalist')}</h1>
          <p className={styles.name}>{nameOf(mentalist.playerId)}</p>
          <p className={styles.note}>
            {t('league.week.mentalistLine', {
              count: mentalist.points,
              dates: datesOf(league.lastWeek, i18n.language),
            })}
          </p>
          <p className={styles.label}>{t('league.week.final')}</p>
          <Ranking league={league} week={league.lastWeek} testId="league-last-week" />
          {card && (
            <button type="button" className={styles.secondary} onClick={() => setSharing(true)}>
              <Icon name="iosShare" size={20} />
              {t('league.week.share')}
            </button>
          )}
        </section>
      )}
      <section className={styles.section} aria-labelledby="league-this-week">
        <h2 id="league-this-week" className={styles.heading}>
          {t('league.week.title')}
        </h2>
        <p className={styles.note}>
          {t('league.week.dates', { dates: datesOf(league.week, i18n.language) })}
        </p>
        <Ranking league={league} week={league.week} testId="league-this-week-ranking" />
      </section>
      {card && (
        <ShareCardSheet
          open={sharing}
          onOpenChange={setSharing}
          title={t('league.card.title')}
          content={card}
          fileName="thelever-mentalist.png"
        />
      )}
    </main>
  );
}

function Ranking({
  league,
  week,
  testId,
}: {
  readonly league: LeagueDto;
  readonly week: LeagueRankingDto;
  readonly testId: string;
}) {
  const { t } = useTranslation();
  const lines = week.ranking.flatMap((line) => {
    const member = league.members.find(({ memberId }) => memberId === line.playerId);
    return member ? [{ ...line, member }] : [];
  });
  return (
    <ol className={styles.members} data-testid={testId}>
      {lines.map(({ playerId, position, points, member }) => (
        <li
          key={playerId}
          className={styles.member}
          data-member={member.nickname}
          data-points={points}
        >
          <span className={styles.points}>{position}</span>
          <Avatar avatar={member.avatar} size="xs" />
          <span className={styles.memberName}>
            {playerId === league.youId
              ? t('league.you', { nickname: member.nickname })
              : member.nickname}
          </span>
          <span className={styles.points}>{t('league.week.points', { count: points })}</span>
        </li>
      ))}
    </ol>
  );
}
