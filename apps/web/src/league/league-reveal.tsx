import type { LeagueDto, LeagueRevealDto } from '@thelever-app/protocol';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import styles from '../daily/daily.module.css';
import { didNotAnswerOf, guessesOf, nicknameOf, votesByOption } from './league-view.ts';

interface LeagueRevealProps {
  readonly league: LeagueDto;
  readonly reveal: LeagueRevealDto;
}

/**
 * «Revelación del día»: the points of whoever sees it, what each member voted with what they had
 * said of it, who guessed whom, and how the world voted, once it has enough answers.
 */
export function LeagueReveal({ league, reveal }: LeagueRevealProps) {
  const { t, i18n } = useTranslation();
  const you = (nickname: string) => t('league.you', { nickname });
  const nameOf = (memberId: string) => nicknameOf(league, memberId, you);
  const list = (memberIds: readonly string[]) =>
    new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
      memberIds.flatMap((memberId) => nameOf(memberId) ?? []),
    );
  const { reading } = reveal;
  const textOf = (optionId: string) =>
    reading.options.find((option) => option.optionId === optionId)?.text ?? '';
  const guesses = guessesOf(league, reveal);
  const yours = guesses.find(({ memberId }) => memberId === league.youId);
  const predictedByYou = new Map(
    reveal.votePredictions
      .filter(({ memberId }) => memberId === league.youId)
      .map(({ playerId, vote }) => [playerId, vote]),
  );
  const voters = reveal.votes.length;
  const missing = didNotAnswerOf(league, reveal);
  const others = yours ? reveal.votes.length - 1 : 0;

  return (
    <main className={styles.main} data-testid="league-reveal" data-day={reveal.day}>
      {reading.name && <h1 className={styles.heading}>{reading.name}</h1>}
      <p className={styles.text}>{reading.text}</p>

      {yours && (
        <section
          className={styles.card}
          data-testid="league-your-points"
          data-points={yours.points}
        >
          <p className={styles.label}>{t('league.reveal.yours')}</p>
          <p className={styles.name}>{t('league.reveal.points', { count: yours.points })}</p>
          <p className={styles.note}>
            {yours.right.length === 0
              ? t('league.reveal.guessedNobody')
              : yours.right.length === others
                ? t('league.reveal.guessedEveryone')
                : t('league.reveal.guessed', { names: list(yours.right) })}
          </p>
        </section>
      )}

      <section className={styles.section} aria-labelledby="league-votes">
        <h2 id="league-votes" className={styles.label}>
          {t('league.reveal.votes')}
        </h2>
        {votesByOption(reveal).map(({ optionId, memberIds }) => (
          <div key={optionId} className={styles.bar}>
            <p className={styles.barLabel}>
              <strong>{textOf(optionId)}</strong>
              <span className={styles.points}>
                {t('league.reveal.count', {
                  count: memberIds.length,
                  percentage: voters === 0 ? 0 : Math.round((memberIds.length / voters) * 100),
                })}
              </span>
            </p>
            {memberIds.length === 0 ? (
              <p className={styles.note}>{t('league.reveal.nobodyChose')}</p>
            ) : (
              <ul className={styles.members}>
                {memberIds.map((memberId) => {
                  const member = league.members.find((each) => each.memberId === memberId);
                  const guess = predictedByYou.get(memberId);
                  return (
                    <li
                      key={memberId}
                      className={styles.member}
                      data-testid="league-vote"
                      data-member={member?.nickname}
                      data-option={optionId}
                    >
                      {member && <Avatar avatar={member.avatar} size="xs" />}
                      <span className={styles.memberName}>
                        {nameOf(memberId) ?? t('league.reveal.gone')}
                        {guess !== undefined && (
                          <span className={styles.leagueLine}>
                            {' '}
                            {t('league.reveal.youSaid', { option: textOf(guess) })}
                          </span>
                        )}
                      </span>
                      {guess !== undefined && (
                        <span
                          role="img"
                          aria-label={
                            guess === optionId ? t('league.reveal.right') : t('league.reveal.wrong')
                          }
                        >
                          <Icon name={guess === optionId ? 'checkCircle' : 'close'} size={18} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
        {missing.length > 0 && (
          <p className={styles.note} data-testid="league-did-not-answer">
            {t('league.reveal.didNotAnswer', { names: list(missing) })}
          </p>
        )}
      </section>

      <section className={styles.section} aria-labelledby="league-guesses">
        <h2 id="league-guesses" className={styles.label}>
          {t('league.reveal.whoGuessedWhom')}
        </h2>
        <ul className={styles.members}>
          {guesses.map(({ memberId, right, points }) => (
            <li
              key={memberId}
              className={styles.member}
              data-testid="league-guesses"
              data-member={league.members.find((each) => each.memberId === memberId)?.nickname}
              data-right={right
                .map((each) => league.members.find((member) => member.memberId === each)?.nickname)
                .join(',')}
            >
              <span className={styles.memberName}>
                <strong>{nameOf(memberId) ?? t('league.reveal.gone')}</strong>
                <span className={styles.leagueLine}>
                  {' · '}
                  {right.length === 0
                    ? t('league.reveal.guessedNobodyOf')
                    : t('league.reveal.guessedOf', { names: list(right) })}
                </span>
              </span>
              <span className={styles.points}>{t('league.reveal.points', { count: points })}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        className={styles.section}
        aria-labelledby="league-world"
        data-testid="league-world"
        data-shown={reading.world.shown}
      >
        <h2 id="league-world" className={styles.label}>
          {t('league.reveal.world')}
        </h2>
        {reading.world.shown ? (
          <>
            <ul className={styles.bars}>
              {reading.world.options.map(({ optionId, percentage }) => (
                <li key={optionId} className={styles.bar}>
                  <span className={styles.barLabel}>
                    <span>{textOf(optionId)}</span>
                    <span>{t('daily.percent', { value: percentage })}</span>
                  </span>
                  <span className={styles.track} aria-hidden="true">
                    <span className={styles.fill} style={{ width: `${percentage}%` }} />
                  </span>
                </li>
              ))}
            </ul>
            <p className={styles.note}>
              {t('daily.worldAnswers', { count: reading.world.answers })}
            </p>
          </>
        ) : (
          <div className={styles.card}>
            <p className={styles.alert}>
              <Icon name="hourglass" size={18} /> {t('daily.fewTitle')}
            </p>
            <p className={styles.note}>{t('daily.fewBody', { needed: reading.world.needed })}</p>
          </div>
        )}
      </section>
    </main>
  );
}
