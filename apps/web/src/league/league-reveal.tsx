import type { LeagueDto, LeagueRevealDto } from '@thelever-app/protocol';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import { RevealScreen } from '../reveal/reveal-screen.tsx';
import styles from './league-reveal.module.css';
import { guessesOf, leagueRevealOf, leagueRevealPlayOf, nicknameOf } from './league-view.ts';

interface LeagueRevealProps {
  readonly league: LeagueDto;
  readonly reveal: LeagueRevealDto;
  /** The menu of the league, in the header. */
  readonly menu: ReactNode;
  /** What the way on says and where it goes: today's dilemma, or the ranking of the week. */
  readonly nextLabel: string;
  readonly onNext: () => void;
  readonly onLike: (liked: boolean) => Promise<void>;
}

/**
 * «Revelación del día»: the reveal of a round of a game, as the group sees it in a room, with what
 * each member voted and how the predictions of whoever sees it went; then who guessed whom, with
 * the points of each, and how the world voted, once it has enough answers.
 */
export function LeagueReveal({
  league,
  reveal,
  menu,
  nextLabel,
  onNext,
  onLike,
}: LeagueRevealProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.reveal} data-testid="league-reveal" data-day={reveal.day}>
      <RevealScreen
        key={reveal.day}
        game={leagueRevealPlayOf(league, reveal)}
        reveal={leagueRevealOf(league, reveal)}
        isLast
        onReady={onNext}
        onMoveEveryoneOn={undefined}
        nextLabel={nextLabel}
        label={t('league.reveal.label', { name: league.name })}
        menu={menu}
        onLike={() => onLike(true)}
        onUnlike={() => onLike(false)}
        onReport={() => undefined}
        after={<WhoGuessedWhom league={league} reveal={reveal} />}
      />
    </div>
  );
}

/** «Quién acertó a quién», the most points first, and «Así votó el mundo». */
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
  const { reading } = reveal;
  const textOf = (optionId: string) =>
    reading.options.find((option) => option.optionId === optionId)?.text ?? '';
  const yourVote = reveal.votes.find(({ memberId }) => memberId === league.youId)?.vote;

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

      <h2 className={styles.heading}>{t('league.reveal.world')}</h2>
      <div data-testid="league-world" data-shown={reading.world.shown}>
        {reading.world.shown ? (
          <div className={styles.world}>
            {reading.world.options.map(({ optionId, percentage }) => {
              const mine = optionId === yourVote;
              return (
                <div key={optionId} className={styles.worldOption} data-yours={mine}>
                  <span className={styles.worldLabel}>
                    <span className={styles.worldText}>
                      {mine
                        ? t('league.reveal.yourVote', { option: textOf(optionId) })
                        : textOf(optionId)}
                    </span>
                    <span className={styles.worldPercent}>
                      {t('daily.percent', { value: percentage })}
                    </span>
                  </span>
                  <span className={styles.track} aria-hidden="true">
                    <span className={styles.fill} style={{ width: `${percentage}%` }} />
                  </span>
                </div>
              );
            })}
            <p className={styles.note}>
              {t('daily.worldAnswers', { count: reading.world.answers })}
            </p>
          </div>
        ) : (
          <div className={styles.few}>
            <Icon name="hourglass" size={24} />
            <span className={styles.fewText}>
              <span className={styles.fewTitle}>{t('daily.fewTitle')}</span>
              <span className={styles.fewBody}>
                {t('daily.fewBody', { needed: reading.world.needed })}
              </span>
            </span>
          </div>
        )}
      </div>
    </>
  );
}
