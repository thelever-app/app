import type { LeagueAmbienceDto, LeagueDto, LeagueRevealDto } from '@thelever-app/protocol';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import type { Shared } from '../game/game-menu.tsx';
import { RevealScreen } from '../reveal/reveal-screen.tsx';
import styles from './league-reveal.module.css';
import {
  guessesOf,
  leagueRevealOf,
  leagueRevealPlayOf,
  lockedOf,
  nicknameOf,
  type Today,
} from './league-view.ts';

type Member = LeagueDto['members'][number];

interface LeagueRevealProps {
  readonly league: LeagueDto;
  readonly reveal: LeagueRevealDto;
  /** Today’s daily dilemma whose reveal it is, still open or closed; none for the day before. */
  readonly today: Today | undefined;
  /** The daily dilemmas between which it goes, when the league plays both. */
  readonly tabs: readonly { readonly ambience: LeagueAmbienceDto; readonly toAnswer: boolean }[];
  readonly onTab: (ambience: LeagueAmbienceDto) => void;
  /** The menu of the league, in the header. */
  readonly menu: ReactNode;
  /** What the way on says and where it goes: today's dilemma, or the ranking of the week. */
  readonly nextLabel: string;
  readonly onNext: () => void;
  readonly onLike: (liked: boolean) => Promise<void>;
  /** Predicts who came in after the member answered, while the day is open. */
  readonly onPredict: () => void;
  /** «Avisar a la liga», while someone is still to answer. */
  readonly onTell: () => Promise<Shared>;
}

/**
 * «Revelación del día»: the reveal of a round of a game, as the group sees it in a room, with what
 * each member voted and how the predictions of whoever sees it went; then who guessed whom, with
 * the points of each. While the day is open it is «Revelación en curso»: it fills in as the others
 * answer, with who is still to answer and who came in after, whose vote shows once predicted.
 */
export function LeagueReveal({
  league,
  reveal,
  today,
  tabs,
  onTab,
  menu,
  nextLabel,
  onNext,
  onLike,
  onPredict,
  onTell,
}: LeagueRevealProps) {
  const { t } = useTranslation();
  const open = today !== undefined && !reveal.final;
  const membersOf = (memberIds: readonly string[]) =>
    memberIds.flatMap((memberId) => league.members.find((m) => m.memberId === memberId) ?? []);
  const toPredict = open ? membersOf(today.toPredict) : [];
  const missing = open ? membersOf(today.missing) : [];
  const locked = open ? membersOf(lockedOf(today)) : [];
  return (
    <div
      className={styles.reveal}
      data-testid="league-reveal"
      data-day={reveal.day}
      data-ambience={reveal.ambience}
      data-final={reveal.final}
    >
      <RevealScreen
        key={`${reveal.day}-${reveal.ambience}`}
        game={leagueRevealPlayOf(league, reveal)}
        reveal={leagueRevealOf(league, reveal)}
        isLast
        onReady={onNext}
        onMoveEveryoneOn={undefined}
        nextLabel={nextLabel}
        label={league.name}
        stage={open ? t('league.reveal.stageOpen') : t('league.reveal.stage')}
        menu={menu}
        tabs={
          tabs.length > 1 && (
            <DailyDilemmaTabs
              tabs={tabs}
              shown={reveal.ambience}
              answering={today !== undefined}
              onTab={onTab}
            />
          )
        }
        before={
          <>
            {toPredict.length > 0 && today && (
              <Newcomers members={toPredict} today={today} onPredict={onPredict} />
            )}
            {missing.length > 0 && <Missing members={missing} onTell={onTell} />}
          </>
        }
        pointsUnit={open ? t('league.reveal.soFar') : undefined}
        onLike={() => onLike(true)}
        onUnlike={() => onLike(false)}
        onReport={() => undefined}
        after={
          <>
            {locked.map((member) => (
              <p
                key={member.memberId}
                className={styles.locked}
                data-testid="league-locked"
                data-member={member.nickname}
              >
                <Avatar avatar={member.avatar} size="xs" />
                <span>
                  <span className={styles.lockedName}>{member.nickname}</span>{' '}
                  {t('league.reveal.locked')}
                </span>
                <span className={styles.lockedIcon}>
                  <Icon name="lock" size={18} />
                </span>
              </p>
            ))}
            <WhoGuessedWhom league={league} reveal={reveal} />
          </>
        }
      />
    </div>
  );
}

/** «Clásico» and «Picante»: the one on screen, and whether the other is still to answer. */
function DailyDilemmaTabs({
  tabs,
  shown,
  answering,
  onTab,
}: {
  readonly tabs: LeagueRevealProps['tabs'];
  readonly shown: LeagueAmbienceDto;
  /** Today’s, where each one is answered or still to answer. */
  readonly answering: boolean;
  readonly onTab: (ambience: LeagueAmbienceDto) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={styles.tabs} role="tablist" aria-label={t('league.reveal.tabs')}>
      {tabs.map(({ ambience, toAnswer }) => (
        <button
          key={ambience}
          type="button"
          role="tab"
          className={styles.tab}
          aria-selected={ambience === shown}
          data-to-answer={toAnswer}
          data-ambience={ambience}
          aria-label={
            toAnswer
              ? t('league.reveal.toAnswer', { name: t(`league.dailyDilemmas.${ambience}.name`) })
              : undefined
          }
          onClick={() => ambience !== shown && onTab(ambience)}
        >
          <Icon
            name={
              answering && !toAnswer
                ? 'checkCircle'
                : ambience === 'spicy'
                  ? 'localFireDepartment'
                  : 'diversity'
            }
            size={18}
          />
          <span className={styles.tabText}>
            {t(`league.dailyDilemmas.${ambience}.name`)}
            {toAnswer && (
              <span className={styles.tabState}>{t('league.reveal.stillToAnswer')}</span>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

/** «Pablo ha entrado en la liga»: who came in after the member answered, to predict them. */
function Newcomers({
  members,
  today,
  onPredict,
}: {
  readonly members: readonly Member[];
  readonly today: Today;
  readonly onPredict: () => void;
}) {
  const { t, i18n } = useTranslation();
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
    members.map(({ nickname }) => nickname),
  );
  const count = members.length;
  const answered = members.every(({ memberId }) => today.answered.includes(memberId));
  const title = t('league.newcomers.title', { names, count });
  return (
    <section
      className={styles.newcomer}
      aria-label={title}
      data-testid="league-newcomers"
      data-members={members.map(({ nickname }) => nickname).join(',')}
    >
      <div className={styles.newcomerHead}>
        <span className={styles.newcomerAvatars}>
          {members.slice(0, 3).map((member) => (
            <Avatar key={member.memberId} avatar={member.avatar} size="sm" />
          ))}
        </span>
        <div className={styles.newcomerText}>
          <p className={styles.newcomerTitle}>{title}</p>
          <p className={styles.newcomerBody}>
            {answered
              ? t('league.newcomers.answered', { count })
              : t('league.newcomers.toAnswer', { count })}
          </p>
        </div>
      </div>
      <button type="button" className={styles.newcomerButton} onClick={onPredict}>
        {t('league.newcomers.predict', { names })}
      </button>
    </section>
  );
}

/** «Falta por responder»: who is still to answer, with when the reveal completes. */
function Missing({
  members,
  onTell,
}: {
  readonly members: readonly Member[];
  readonly onTell: () => Promise<Shared>;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <section className={styles.pending} aria-label={t('league.reveal.missingRegion')}>
      <span className={styles.pendingLabel}>{t('league.reveal.missing')}</span>
      <ul className={styles.pendingList} data-testid="league-missing">
        {members.map((member) => (
          <li key={member.memberId} className={styles.pendingMember} data-member={member.nickname}>
            {member.nickname}
          </li>
        ))}
      </ul>
      <span className={styles.pendingNote}>{t('league.reveal.inProgress')}</span>
      <button
        type="button"
        className={styles.tell}
        onClick={() => void onTell().then((shared) => setCopied(shared === 'copied'))}
      >
        <Icon name="iosShare" size={20} />
        {copied ? t('gameMenu.copied') : t('league.menu.tell')}
      </button>
    </section>
  );
}

/** «Quién acertó a quién», the most points first. */
function WhoGuessedWhom({
  league,
  reveal,
}: {
  readonly league: LeagueDto;
  readonly reveal: LeagueRevealDto;
}) {
  const { t, i18n } = useTranslation();
  const you = (nickname: string) => t('league.you', { nickname });
  const nameOf = (memberId: string) => nicknameOf(league, memberId, you);
  const list = (memberIds: readonly string[]) =>
    new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
      memberIds.flatMap((memberId) => nameOf(memberId) ?? []),
    );
  const memberOf = (memberId: string) =>
    league.members.find((member) => member.memberId === memberId);

  return (
    <>
      <h2 className={styles.heading}>{t('league.reveal.whoGuessedWhom')}</h2>
      <ul className={styles.guesses}>
        {guessesOf(league, reveal).map(({ memberId, right, points }) => {
          const member = memberOf(memberId);
          const own = memberId === league.youId;
          return (
            <li
              key={memberId}
              className={styles.guess}
              data-own={own}
              data-testid="league-guesses"
              data-member={member?.nickname}
              data-right={right.map((each) => memberOf(each)?.nickname).join(',')}
            >
              {member && <Avatar avatar={member.avatar} size="s" />}
              <span className={styles.guessText}>
                <span className={styles.guessName}>
                  {nameOf(memberId) ?? t('league.reveal.gone')}
                </span>
                <span className={styles.guessLine}>
                  {right.length === 0
                    ? t('league.reveal.guessedNobodyOf')
                    : t('league.reveal.guessedOf', { names: list(right) })}
                </span>
              </span>
              <span className={styles.guessPoints}>
                {t('league.reveal.plus', { count: points })}
              </span>
              {own && <span hidden data-testid="league-your-points" data-points={points} />}
            </li>
          );
        })}
      </ul>
    </>
  );
}
