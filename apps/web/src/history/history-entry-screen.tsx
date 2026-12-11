import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { HISTORY_PATH } from '../account/account-paths.ts';
import { DistributionBars, optionColorOf, sharesOf } from '../components/distribution-bars.tsx';
import { RankingRow, RankingRows } from '../components/ranking-row.tsx';
import screen from '../screens/screen.module.css';
import { SettingsHeader } from '../settings/settings-header.tsx';
import { playedOn } from './played-on.ts';
import { useForgottenPlayers } from './use-forgotten-players.ts';
import styles from './history.module.css';

/**
 * /history/:gameId: a game of the history as it ended. In a nominal room, how the group split on
 * each dilemma, with the own vote; in an anonymous one, only the own votes. Then the ranking, where
 * whoever deleted their data is «Jugador».
 */
export function HistoryEntryScreen() {
  const { t, i18n } = useTranslation();
  const { gameId } = useParams();
  const { history } = useAccount();
  const entry = history.find((kept) => kept.gameId === gameId);
  const forgotten = useForgottenPlayers(entry ? [entry] : []);
  const [now] = useState(() => new Date());
  const rankingTitle = useId();
  const votesTitle = useId();
  if (!entry) return <Navigate to={HISTORY_PATH} replace />;
  const nominal = entry.variant === 'nominal';

  return (
    <div className={screen.screen}>
      <SettingsHeader title={t('history.room', { count: entry.playerCount })} back={HISTORY_PATH} />
      <main className={styles.main}>
        <p className={styles.muted}>
          {[
            playedOn(entry.playedAt, now, i18n.language, t),
            t('history.players', { count: entry.playerCount }),
            t(`history.roomVariant.${entry.variant}`),
            t('history.placed', {
              place: t('ranking.position', { position: entry.position }),
            }),
          ].join(' · ')}
        </p>
        {nominal ? (
          entry.dilemmas.map(({ dilemmaId, text, options, vote, split }) => {
            const counts = options.map(
              ({ optionId }) => split?.find((part) => part.optionId === optionId)?.count ?? 0,
            );
            const shares = sharesOf(counts);
            return (
              <section key={dilemmaId} className={styles.section}>
                <h2 className={styles.dilemma}>{text}</h2>
                <DistributionBars
                  heading="h3"
                  options={options.map(({ optionId, text: option }, index) => ({
                    optionId,
                    text: optionId === vote ? t('history.yourVote', { option }) : option,
                    count: counts[index] ?? 0,
                    share: shares[index] ?? 0,
                    color: optionColorOf(index, options.length),
                  }))}
                />
              </section>
            );
          })
        ) : (
          <section className={styles.section} aria-labelledby={votesTitle}>
            <h2 id={votesTitle} className={styles.heading}>
              {t('history.yourVotes')}
            </h2>
            <ul className={styles.votes}>
              {entry.dilemmas.map(({ dilemmaId, text, options, vote }) => (
                <li key={dilemmaId} className={styles.vote}>
                  <span className={styles.dilemma}>{text}</span>
                  <span className={styles.muted}>
                    {options.find(({ optionId }) => optionId === vote)?.text ?? t('history.noVote')}
                  </span>
                </li>
              ))}
            </ul>
            <p className={styles.note}>{t('history.noSplit')}</p>
          </section>
        )}
        <section className={styles.section}>
          <h2 id={rankingTitle} className={styles.heading}>
            {nominal ? t('history.ranking') : t('history.rankingAnonymous')}
          </h2>
          <RankingRows labelledBy={rankingTitle}>
            {entry.ranking.map(({ playerId, nickname, avatar, position }) => {
              const name =
                nickname === null || forgotten.has(playerId) ? t('history.forgotten') : nickname;
              const self = playerId === entry.playerId;
              return (
                <RankingRow
                  key={playerId}
                  position={position}
                  avatar={avatar}
                  name={self ? t('playerList.you', { name }) : name}
                  self={self}
                />
              );
            })}
          </RankingRows>
        </section>
        <p className={styles.note}>
          {nominal ? t('history.footnote.nominal') : t('history.footnote.anonymous')}
        </p>
      </main>
    </div>
  );
}
