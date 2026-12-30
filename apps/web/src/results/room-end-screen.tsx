import type { GameStateDto } from '@thelever-app/protocol';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SignInNotice } from '../account/sign-in-notice.tsx';
import mascotCelebrating from '../assets/brand/mascot-celebrating.svg';
import { GameHeader } from '../components/game-header.tsx';
import { Icon } from '../components/icon.tsx';
import { isAnonymous, usePlayerName } from '../components/players.ts';
import { SupportLink, useSupportInvitation } from '../donations/support-line.tsx';
import { FeedbackRequest } from '../feedback/feedback-request.tsx';
import { GameMenu } from '../game/game-menu.tsx';
import { InstallOffer, useInstallOffer } from '../install/install-offer.tsx';
import { ResearchReminder, useResearchReminder } from '../research/research-reminder.tsx';
import end from './end-screen.module.css';
import { GameCardSheet } from './game-card-sheet.tsx';
import { GoOnTomorrowSheet } from './go-on-tomorrow-sheet.tsx';
import { RankingList } from './ranking-screen.tsx';
import styles from './room-end-screen.module.css';
import { type PlayedDilemma, SendDilemmaSheet } from './send-dilemma-sheet.tsx';
import { ShareTheLever } from './share-the-lever.tsx';
import { TitlesSummary } from './titles-summary.tsx';
import { useEndOfGame } from './use-end-of-game.ts';

interface RoomEndScreenProps {
  readonly roomId: string;
  readonly game: GameStateDto;
  /** Whether the player was the host when the game ended, whoever takes the role afterwards. */
  readonly endedAsHost: boolean;
  /** Back to the start: out of the room, from the menu of the game or the footer. */
  readonly onLeave: () => void;
  /** Any player takes who is still in the room to the lobby of a new game. */
  readonly onRematch: () => void;
  /** A dilemma the player played, chosen on a sheet, to another group in a sent game. */
  readonly onSendDilemma: (dilemma: PlayedDilemma) => void;
  /** Back to the titles and the ranking, on the player's own device. */
  readonly onReview: () => void;
}

/**
 * The end of a game in a room: the place of the player and their card, the ranking and the titles,
 * and what comes next, always at hand: a game for the group to go on tomorrow, a rematch now, or
 * the way back to the start, next to which whoever is not the host shares TheLever with another
 * group: they came because someone brought it. The rest is in the menu. Last of all, one notice at
 * most: the reminder of the research consent the one time it is due, the offer to install the app,
 * as whoever came by a QR never saw the start, or the way to sign in.
 */
export function RoomEndScreen({
  roomId,
  game,
  endedAsHost,
  onLeave,
  onRematch,
  onSendDilemma,
  onReview,
}: RoomEndScreenProps) {
  const { t, i18n } = useTranslation();
  const nameOf = usePlayerName();
  const titleId = useId();
  const rankingId = useId();
  const titlesId = useId();
  const [sharing, setSharing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [goingOn, setGoingOn] = useState(false);
  // Drawn once, when the end shows: the feedback is not asked for on an end that invites to support.
  const supportInvited = useSupportInvitation();
  const installOffer = useInstallOffer();
  // The one time it is due, the reminder of the research consent is the notice of this end.
  const researchReminder = useResearchReminder();
  const { mine, knowers, inGame, hasPlayed, dilemmasToSend, entry } = useEndOfGame(game);
  const anonymous = isAnonymous(game);

  return (
    <div className={end.screen}>
      <GameHeader
        label={t('end.label')}
        menu={
          <GameMenu
            onReview={onReview}
            onSendDilemma={dilemmasToSend.length > 0 ? () => setChoosing(true) : undefined}
            onLeave={onLeave}
          />
        }
      />
      <main className={styles.main} tabIndex={0} aria-labelledby={titleId}>
        <div className={styles.heading}>
          <div className={styles.summary}>
            <h1 id={titleId} className={end.title}>
              {mine ? t('end.position', { position: mine.position }) : t('end.title')}
            </h1>
            {!inGame && <p className={end.place}>{t('end.notInGame')}</p>}
            {knowers.length > 0 && (
              <p className={end.place} data-testid="end-known-best">
                {t('end.knownBest', {
                  names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
                    knowers.map((player) => nameOf(player)),
                  ),
                  count: knowers.length,
                })}
              </p>
            )}
            {inGame && (
              <button type="button" className={styles.card} onClick={() => setSharing(true)}>
                <Icon name="iosShare" size={18} />
                <span className={styles.cardText}>
                  {anonymous ? t('end.shareGroupCard') : t('end.shareCard')}
                </span>
              </button>
            )}
          </div>
          <img
            className={styles.mascot}
            src={mascotCelebrating}
            alt={t('end.mascot')}
            width={88}
            height={88}
          />
        </div>
        {game.ranking && (
          <section className={end.section} aria-labelledby={rankingId}>
            <h2 id={rankingId} className={end.sectionTitle}>
              {anonymous ? t('ranking.title') : t('ranking.nominalTitle')}
            </h2>
            <RankingList game={game} labelledBy={rankingId} />
          </section>
        )}
        {(game.results?.titles.length ?? 0) > 0 && (
          <section className={end.section} aria-labelledby={titlesId}>
            <h2 id={titlesId} className={end.sectionTitle}>
              {t('end.titles')}
            </h2>
            <TitlesSummary game={game} labelledBy={titlesId} />
          </section>
        )}
        {supportInvited && <SupportLink />}
        {researchReminder && hasPlayed ? (
          <ResearchReminder />
        ) : installOffer.shown ? (
          <InstallOffer offer={installOffer} moment="game-end" />
        ) : (
          entry && <SignInNotice icon="bookmarkAdd" />
        )}
      </main>
      <footer className={styles.footer}>
        <div className={styles.next}>
          <button type="button" className={styles.tomorrow} onClick={() => setGoingOn(true)}>
            <Icon name={game.gameForTomorrow?.sent ? 'checkCircle' : 'eventUpcoming'} size={20} />
            {t('end.goOnTomorrow.title')}
          </button>
          <button type="button" className={styles.rematch} onClick={onRematch}>
            <Icon name="replay" size={20} />
            {t('end.rematch')}
          </button>
        </div>
        <div className={styles.last}>
          <button type="button" className={styles.home} onClick={onLeave}>
            {t('end.home')}
          </button>
          {inGame && !endedAsHost && <ShareTheLever />}
        </div>
      </footer>
      {hasPlayed && (
        <FeedbackRequest
          key={game.gameId}
          experience={game.gameId}
          moment="game-end"
          ambience={game.ambience}
          waits={supportInvited}
        />
      )}
      {game.gameForTomorrow && (
        <GoOnTomorrowSheet
          roomId={roomId}
          tomorrow={game.gameForTomorrow}
          open={goingOn}
          onOpenChange={setGoingOn}
        />
      )}
      <SendDilemmaSheet
        open={choosing}
        onOpenChange={setChoosing}
        dilemmas={dilemmasToSend}
        onChoose={onSendDilemma}
      />
      {inGame && <GameCardSheet game={game} open={sharing} onOpenChange={setSharing} />}
    </div>
  );
}
