import type { LeagueDto, LeagueRankingDto, LeagueWeekTitleDto } from '@thelever-app/protocol';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { RankingRow, RankingRows } from '../components/ranking-row.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import type { CardContent } from '../results/card-content.ts';
import { ShareCardSheet } from '../results/share-card-sheet.tsx';
import { TITLE_ICONS } from '../results/titles.ts';
import screen from '../screens/screen.module.css';
import styles from './league.module.css';
import { mentalistOf, nicknameOf } from './league-view.ts';

/** «Del 7 al 13 de diciembre», or «7–13 dic» on a card, as the language of the device says a range of days. */
export function datesOf(
  week: LeagueRankingDto,
  language: string,
  month: 'long' | 'short' = 'long',
): string {
  const noonOf = (day: string) => new Date(`${day}T12:00:00Z`);
  return new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month,
    timeZone: 'UTC',
  }).formatRange(noonOf(week.monday), noonOf(week.sunday));
}

/** The card of the Mentalist of the week that has just closed, with its final ranking; none if nobody scored. */
export function useMentalistCard(league: LeagueDto): CardContent | undefined {
  const { t, i18n } = useTranslation();
  const mentalist = mentalistOf(league.lastWeek);
  if (!mentalist) return undefined;
  const avatarOf = (memberId: string) =>
    [...league.members, ...league.takenOut].find((member) => member.memberId === memberId)?.avatar;
  const headline = nicknameOf(league, mentalist.playerId, (nickname) => nickname) ?? '';
  const avatar = avatarOf(mentalist.playerId);
  return {
    design: 'league',
    eyebrow: [league.name, datesOf(league.lastWeek, i18n.language, 'short')],
    headline,
    subline: t('league.week.mentalist'),
    ...(avatar && { person: { avatar, name: headline } }),
    sections: [
      {
        kind: 'ranking',
        label: t('league.card.ranking'),
        lines: league.lastWeek.ranking.flatMap(({ playerId, position, points }) => {
          const name = nicknameOf(league, playerId, (nickname) => nickname);
          const face = avatarOf(playerId);
          return name && face
            ? [
                {
                  position,
                  name,
                  points: t('league.week.points', { count: points }),
                  score: new Intl.NumberFormat(i18n.language).format(points),
                  avatar: face,
                },
              ]
            : [];
        }),
      },
    ],
    invitation: t('card.invitation'),
  };
}

/** «La tarjeta de la semana», to share the Mentalist of the week. */
export function MentalistCardSheet({
  card,
  open,
  onOpenChange,
}: {
  readonly card: CardContent;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <ShareCardSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('league.card.title')}
      content={card}
      fileName="thelever-mentalist.png"
    />
  );
}

/**
 * The titles of the week that has just closed, each in a row: its symbol and name, who holds it,
 * with their avatars, and the fact that earned it.
 */
function WeekTitles({ league }: { readonly league: LeagueDto }) {
  const { t, i18n } = useTranslation();
  const you = (nickname: string) => t('league.you', { nickname });
  const memberOf = (memberId: string) =>
    league.members.find((member) => member.memberId === memberId);
  const holdersOf = ({ winners }: LeagueWeekTitleDto) =>
    winners.flatMap(({ playerIds }) => playerIds).filter((id, at, all) => all.indexOf(id) === at);
  const factsOf = (title: LeagueWeekTitleDto) =>
    [
      ...new Set(
        title.winners.map(({ count, of }) =>
          t(`results.facts.${title.title}`, { count, of: of ?? 0 }),
        ),
      ),
    ].join(' · ');

  return (
    <section
      className={styles.weekTitles}
      aria-labelledby="league-week-titles"
      data-testid="league-week-titles"
    >
      <h2 id="league-week-titles" className={styles.rankingSubtitle}>
        {t('league.week.titles')}
      </h2>
      <ul className={styles.titleRows}>
        {league.lastWeek.titles.map((title) => {
          const holders = holdersOf(title);
          return (
            <li
              key={title.title}
              className={styles.titleRow}
              data-title={title.title}
              data-members={holders
                .map((memberId) => nicknameOf(league, memberId, (nickname) => nickname))
                .join(',')}
              data-count={title.winners[0]?.count}
              data-of={title.winners[0]?.of ?? undefined}
            >
              <span className={styles.titleSign} aria-hidden="true">
                <Icon name={TITLE_ICONS[title.title]} size={20} />
              </span>
              <span className={styles.titleBody}>
                <span className={styles.titleLine}>
                  <span className={styles.titleName}>{t(`results.titles.${title.title}`)}</span>
                  <span className={styles.titleWho}>
                    <span className={styles.titleAvatars}>
                      {holders.flatMap((memberId) => {
                        const member = memberOf(memberId);
                        return member ? (
                          <Avatar
                            key={memberId}
                            avatar={member.avatar}
                            size="xs"
                            name={nicknameOf(league, memberId, you)}
                          />
                        ) : (
                          []
                        );
                      })}
                    </span>
                    <span className={styles.titleNames}>
                      {new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
                        holders.flatMap((memberId) => nicknameOf(league, memberId, you) ?? []),
                      )}
                    </span>
                  </span>
                </span>
                <span className={styles.titleFact}>{factsOf(title)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The week that has just closed: its Mentalist, as a title of a game, its titles of the week, its
 * final ranking and its card to share.
 */
export function LeagueWeek({
  league,
  onClose,
}: {
  readonly league: LeagueDto;
  /** Back to the home of the league. */
  readonly onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [sharing, setSharing] = useState(false);
  const mentalist = mentalistOf(league.lastWeek);
  const mentalistMember = league.members.find(({ memberId }) => memberId === mentalist?.playerId);
  const you = (nickname: string) => t('league.you', { nickname });
  const nameOf = (memberId: string) => nicknameOf(league, memberId, you);
  const lastWeekDates = datesOf(league.lastWeek, i18n.language);
  const card = useMentalistCard(league);

  return (
    <div
      className={`${screen.screen} ${screen.fixed}`}
      data-testid="league-week"
      data-league={league.name}
    >
      <ScreenHeader back={onClose} backLabel={t('league.back')} />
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
        {league.lastWeek.titles.length > 0 && <WeekTitles league={league} />}
        <section className={styles.ranking} aria-labelledby="league-final">
          {mentalist ? (
            <h2 id="league-final" className={styles.rankingSubtitle}>
              {t('league.week.final')}
            </h2>
          ) : (
            <h1 id="league-final" className={styles.rankingTitle}>
              {t('league.week.final')}
            </h1>
          )}
          <WeekRanking
            league={league}
            week={league.lastWeek}
            labelledBy="league-final"
            testId="league-last-week"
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
      {card && <MentalistCardSheet card={card} open={sharing} onOpenChange={setSharing} />}
    </div>
  );
}

/** A ranking of a week, the Mentalist marked. */
export function WeekRanking({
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
