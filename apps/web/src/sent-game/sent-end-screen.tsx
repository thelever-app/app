import type { AmbienceOrCustomDto } from '@thelever-app/protocol';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import mascotCelebrating from '../assets/brand/mascot-celebrating.svg';
import { GameHeader } from '../components/game-header.tsx';
import { Icon } from '../components/icon.tsx';
import { isAnonymous, usePlayerName } from '../components/players.ts';
import { SupportLink, useSupportInvitation } from '../donations/support-line.tsx';
import { FeedbackRequest } from '../feedback/feedback-request.tsx';
import type { SentPlay } from '../game/play-state.ts';
import styles from '../results/end-screen.module.css';
import { GameCardSheet } from '../results/game-card-sheet.tsx';
import { RankingList } from '../results/ranking-screen.tsx';
import { type PlayedDilemma, SendDilemmaSheet } from '../results/send-dilemma-sheet.tsx';
import { TITLE_ICONS, titlesOf } from '../results/titles.ts';
import { TitlesSummary } from '../results/titles-summary.tsx';
import { useEndOfGame } from '../results/use-end-of-game.ts';

interface SentEndScreenProps {
  readonly game: SentPlay;
  /** Which sent game it is, and its ambience, as the feedback is asked after it. */
  readonly sentGame: { readonly id: string; readonly ambience: AmbienceOrCustomDto };
  /** Back to the start. */
  readonly onHome: () => void;
  /** Another one to the same group. */
  readonly onSendAnother: () => void;
  /** A dilemma the player played, chosen on a sheet, to another group in a sent game. */
  readonly onSendDilemma: (dilemma: PlayedDilemma) => void;
  /** When its result is deleted. */
  readonly deletion: string;
  /** Back to the titles and the ranking. */
  readonly onReview: () => void;
  /** Back to the reveal of the first dilemma, to go through them again. */
  readonly onReviewDilemmas: () => void;
}

/**
 * The end of a sent game: the place of the player, another one to the same group, the card to
 * share, the way back to the titles, the ranking and the dilemmas, when the result is deleted and,
 * as the group is not together, that the live mode is there for when it is.
 */
export function SentEndScreen({
  game,
  sentGame,
  onHome,
  onSendAnother,
  onSendDilemma,
  deletion,
  onReview,
  onReviewDilemmas,
}: SentEndScreenProps) {
  const { t, i18n } = useTranslation();
  const nameOf = usePlayerName();
  const titleId = useId();
  const rankingId = useId();
  const titlesId = useId();
  const liveId = useId();
  const [sharing, setSharing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  // Drawn once, when the end shows: the feedback is not asked for on an end that invites to support.
  const supportInvited = useSupportInvitation();
  const { mine, knowers, hasPlayed, dilemmasToSend } = useEndOfGame(game);
  const anonymous = isAnonymous(game);
  const myTitles = titlesOf(game.results, game.playerId);

  return (
    <div className={styles.screen}>
      <GameHeader label={t('end.label')} />
      <main className={styles.main} tabIndex={0} aria-labelledby={titleId}>
        <div className={styles.summary}>
          <div className={styles.heading}>
            <h1 id={titleId} className={styles.title}>
              {t('end.title')}
            </h1>
            <img src={mascotCelebrating} alt={t('end.mascot')} width={88} height={88} />
          </div>
          {mine && myTitles.length > 0 && (
            <ul className={styles.myTitles} data-testid="end-my-titles">
              {myTitles.map(({ title }) => (
                <li key={title} className={styles.mentalist}>
                  <Icon name={TITLE_ICONS[title]} size={18} />
                  {t(`results.titles.${title}`)}
                </li>
              ))}
            </ul>
          )}
          {mine && game.ranking && (
            <p className={styles.place} data-testid="end-place">
              {t(anonymous ? 'end.place' : 'end.placeNominal', {
                position: mine.position,
                players: game.ranking.length,
                count: mine.points,
              })}
              {knowers.length > 0 &&
                ` ${t('end.knownBest', {
                  names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
                    knowers.map((player) => nameOf(player)),
                  ),
                  count: knowers.length,
                })}`}
            </p>
          )}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.rematch} onClick={onSendAnother}>
            <Icon name="forum" size={20} />
            {t('sentGame.end.sendAnother')}
          </button>
          <button type="button" className={styles.shareCard} onClick={() => setSharing(true)}>
            <Icon name="iosShare" size={20} />
            {anonymous ? t('end.shareGroupCard') : t('end.shareCard')}
          </button>
          {dilemmasToSend.length > 0 && (
            <button type="button" className={styles.shareCard} onClick={() => setChoosing(true)}>
              <Icon name="groupAdd" size={20} />
              {t('end.sendDilemma.button')}
            </button>
          )}
          <button type="button" className={styles.shareCard} onClick={onReview}>
            <Icon name="leaderboard" size={20} />
            {t('end.review')}
          </button>
          <button type="button" className={styles.shareCard} onClick={onReviewDilemmas}>
            <Icon name="formatListNumbered" size={20} />
            {t('end.reviewDilemmas')}
          </button>
          {supportInvited && <SupportLink />}
        </div>
        <section className={styles.liveNotice} aria-labelledby={liveId}>
          <span className={styles.liveSign}>
            <Icon name="groups" size={22} />
          </span>
          <div className={styles.liveText}>
            <h2 id={liveId} className={styles.liveTitle}>
              {t('sentGame.end.live.title')}
            </h2>
            <p className={styles.liveBody}>{t('sentGame.end.live.text')}</p>
          </div>
        </section>
        {game.ranking && (
          <section className={styles.section} aria-labelledby={rankingId}>
            <h2 id={rankingId} className={styles.sectionTitle}>
              {anonymous ? t('ranking.title') : t('ranking.nominalTitle')}
            </h2>
            <RankingList game={game} labelledBy={rankingId} />
          </section>
        )}
        {(game.results?.titles.length ?? 0) > 0 && (
          <section className={styles.section} aria-labelledby={titlesId}>
            <h2 id={titlesId} className={styles.sectionTitle}>
              {t('end.titles')}
            </h2>
            <TitlesSummary game={game} labelledBy={titlesId} />
          </section>
        )}
      </main>
      <footer className={styles.footer}>
        <span className={styles.closes}>{deletion}</span>
        <button type="button" className={styles.leave} onClick={onHome}>
          {t('end.home')}
        </button>
      </footer>
      {hasPlayed && (
        <FeedbackRequest
          key={sentGame.id}
          experience={sentGame.id}
          moment="game-end"
          ambience={sentGame.ambience}
          waits={supportInvited}
        />
      )}
      <SendDilemmaSheet
        open={choosing}
        onOpenChange={setChoosing}
        dilemmas={dilemmasToSend}
        onChoose={onSendDilemma}
      />
      <GameCardSheet game={game} open={sharing} onOpenChange={setSharing} />
    </div>
  );
}
