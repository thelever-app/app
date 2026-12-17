import { type AmbienceOrCustomDto, GAP_MARKER } from '@thelever-app/protocol';
import { inRoom, type PlayState } from '../game/play-state.ts';
import { rememberFinishedGame } from '../install/install-offer-state.ts';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import mascotCelebrating from '../assets/brand/mascot-celebrating.svg';
import { useAccount } from '../account/account-context.tsx';
import { SignInNotice } from '../account/sign-in-notice.tsx';
import { Avatar } from '../avatar/avatar.tsx';
import { GameHeader } from '../components/game-header.tsx';
import { Icon } from '../components/icon.tsx';
import { Switch } from '../components/switch.tsx';
import { SupportLink, useSupportInvitation } from '../donations/support-line.tsx';
import { FeedbackRequest } from '../feedback/feedback-request.tsx';
import { isAnonymous, usePlayerName } from '../components/players.ts';
import { GameMenu } from '../game/game-menu.tsx';
import { playedIn, rememberPlayed } from '../game/played-dilemmas.ts';
import { groupCardOf, personalCardOf, type CardContent } from './card-content.ts';
import { RankingList } from './ranking-screen.tsx';
import { type PlayedDilemma, SendDilemmaSheet } from './send-dilemma-sheet.tsx';
import { ShareCardSheet } from './share-card-sheet.tsx';
import cardStyles from './share-card-sheet.module.css';
import { TITLE_ICONS, soulmatesOf, titlesOf } from './titles.ts';
import { TitlesSummary } from './titles-summary.tsx';
import styles from './end-screen.module.css';

interface EndScreenProps {
  readonly game: PlayState;
  /** Out of the room, from the menu of the game, or, from a sent game, back to the start. */
  readonly onLeave: () => void;
  /** In a room: the host takes who is still in it to the lobby of a new game. */
  readonly onRematch?: (() => void) | undefined;
  /** In a sent game: another one to the same group, instead of the rematch. */
  readonly onSendAnother?: (() => void) | undefined;
  /** A dilemma the player played, chosen on a sheet, to another group in a sent game. */
  readonly onSendDilemma?: ((dilemma: PlayedDilemma) => void) | undefined;
  /** In a sent game: when its result is deleted, instead of when the room closes. */
  readonly deletion?: string | undefined;
  /** Back to the titles and the ranking, on the player's own device. */
  readonly onReview?: (() => void) | undefined;
  /** In a sent game: back to the reveal of the first dilemma, to go through them again. */
  readonly onReviewDilemmas?: (() => void) | undefined;
  /** In a sent game: which one, and its ambience, as the feedback is asked after it. */
  readonly sentGame?: { readonly id: string; readonly ambience: AmbienceOrCustomDto } | undefined;
}

/**
 * The end of the game: the place of the player, who is still in the room and who has left, the
 * card to share, the rematch for the host, the way back to the titles and the ranking, in a sent
 * game also to the dilemmas, and the way out; in a sent game, another one to the same group, when the result is deleted and, as the group
 * is not together, that the live mode is there for when it is. Nothing is played any more, and the
 * device keeps the dilemmas the player played, so the next games put first what nobody played.
 */
export function EndScreen({
  game,
  onLeave,
  onRematch,
  onSendAnother,
  onSendDilemma,
  deletion,
  onReview,
  onReviewDilemmas,
  sentGame,
}: EndScreenProps) {
  const { t, i18n } = useTranslation();
  const nameOf = usePlayerName();
  const titleId = useId();
  const roomId = useId();
  const rankingId = useId();
  const titlesId = useId();
  const liveId = useId();
  const [sharing, setSharing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [showNames, setShowNames] = useState(false);
  // Drawn once, when the end shows: the feedback is not asked for on an end that invites to support.
  const supportInvited = useSupportInvitation();
  const anonymous = isAnonymous(game);
  const list = (names: readonly string[]) =>
    new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(names);
  const mine = game.ranking?.find(({ playerId }) => playerId === game.playerId);
  const staying = game.players.filter(({ left }) => !left);
  const gone = game.players.filter(({ left }) => left).map(({ nickname }) => nickname);
  const room = inRoom(game) ? game : undefined;
  const host = room && game.players.find(({ playerId }) => playerId === room.hostId);
  const isHost = room?.hostId === game.playerId;
  const myTitles = titlesOf(game.results, game.playerId);
  const knowers = (game.results?.knownBestBy?.playerIds ?? []).flatMap((playerId) =>
    game.players.filter((player) => player.playerId === playerId),
  );

  // Once per game: a new state of the same game, as someone leaves, keeps the same dilemmas. Who
  // came once it had ended played none of them.
  const gameId = room?.gameId ?? 'sent-game';
  const inGame = room?.inGame ?? true;
  const playedIds = inGame ? playedIn(game) : [];
  const played = playedIds.join();
  // A dilemma about someone of the group is left out: a small group it is sent to would not play it.
  // A private one too: only the catalog is sent to a group.
  const playedDilemmas = game.dilemmas.filter(
    ({ dilemmaId, text, options, private: isPrivate }) =>
      playedIds.includes(dilemmaId) &&
      !isPrivate &&
      ![text, ...options.map((option) => option.text)].some((written) =>
        written.includes(GAP_MARKER),
      ),
  );
  useEffect(() => {
    if (played === '') return;
    rememberPlayed(played.split(','));
    // A closed offer to install the app comes back after a finished game.
    rememberFinishedGame(Date.now());
  }, [gameId, played]);

  // The game as it ended goes to the history, once: the device keeps it whatever comes after.
  const { keep } = useAccount();
  const entry = room?.history ?? null;
  const kept = useRef<string>(undefined);
  useEffect(() => {
    if (!entry || kept.current === entry.gameId) return;
    kept.current = entry.gameId;
    keep(entry);
  }, [entry, keep]);

  // Each state of the game is a new object, also when nothing on the card changes, as someone
  // connects: the card stays the same object until what it says changes, so it is drawn only then.
  const said = JSON.stringify(
    anonymous
      ? groupCardOf(game, t, i18n.language)
      : personalCardOf(game, t, showNames, i18n.language),
  );
  const card = useMemo(() => JSON.parse(said) as CardContent, [said]);
  const others = [
    ...knowers.map(({ nickname }) => nickname),
    ...soulmatesOf(game.results, game.playerId).flatMap((playerId) =>
      game.players.filter((player) => player.playerId === playerId).map(({ nickname }) => nickname),
    ),
  ];
  const named = [...new Set(others)];

  return (
    <div className={styles.screen}>
      <GameHeader label={t('end.label')} menu={room && <GameMenu onLeave={onLeave} />} />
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
          {!inGame && <p className={styles.place}>{t('end.notInGame')}</p>}
          {mine && game.ranking && (
            <p className={styles.place} data-testid="end-place">
              {anonymous
                ? t('end.place', {
                    position: mine.position,
                    players: game.ranking.length,
                    count: mine.points,
                  })
                : t('end.placeNominal', {
                    position: mine.position,
                    players: game.ranking.length,
                    count: mine.points,
                  })}
              {knowers.length > 0 &&
                ` ${t('end.knownBest', {
                  names: list(knowers.map((player) => nameOf(player))),
                  count: knowers.length,
                })}`}
            </p>
          )}
        </div>
        <div className={styles.actions}>
          {isHost && onRematch && (
            <button type="button" className={styles.rematch} onClick={onRematch}>
              <Icon name="replay" size={20} />
              {t('end.rematch')}
            </button>
          )}
          {onSendAnother && (
            <button type="button" className={styles.rematch} onClick={onSendAnother}>
              <Icon name="forum" size={20} />
              {t('sentGame.end.sendAnother')}
            </button>
          )}
          {inGame && (
            <button type="button" className={styles.shareCard} onClick={() => setSharing(true)}>
              <Icon name="iosShare" size={20} />
              {anonymous ? t('end.shareGroupCard') : t('end.shareCard')}
            </button>
          )}
          {onSendDilemma && playedDilemmas.length > 0 && (
            <button type="button" className={styles.shareCard} onClick={() => setChoosing(true)}>
              <Icon name="groupAdd" size={20} />
              {t('end.sendDilemma.button')}
            </button>
          )}
          {onReview && (
            <button type="button" className={styles.shareCard} onClick={onReview}>
              <Icon name="leaderboard" size={20} />
              {t('end.review')}
            </button>
          )}
          {onReviewDilemmas && (
            <button type="button" className={styles.shareCard} onClick={onReviewDilemmas}>
              <Icon name="formatListNumbered" size={20} />
              {t('end.reviewDilemmas')}
            </button>
          )}
          {!isHost && host && (
            <p className={styles.rematchGuest}>{t('end.rematchGuest', { host: host.nickname })}</p>
          )}
          {supportInvited && <SupportLink />}
        </div>
        {entry && <SignInNotice icon="bookmarkAdd" />}
        {!room && (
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
        )}
        {game.ranking && (
          <section className={styles.room} aria-labelledby={rankingId}>
            <h2 id={rankingId} className={styles.roomTitle}>
              {anonymous ? t('ranking.title') : t('ranking.nominalTitle')}
            </h2>
            <RankingList game={game} labelledBy={rankingId} />
          </section>
        )}
        {(game.results?.titles.length ?? 0) > 0 && (
          <section className={styles.room} aria-labelledby={titlesId}>
            <h2 id={titlesId} className={styles.roomTitle}>
              {t('end.titles')}
            </h2>
            <TitlesSummary game={game} labelledBy={titlesId} />
          </section>
        )}
        {room && (
          <section className={styles.room} aria-labelledby={roomId}>
            <h2 id={roomId} className={styles.roomTitle}>
              {t('end.inRoom', { count: staying.length })}
            </h2>
            <ul className={styles.avatars}>
              {staying.map((player) => (
                <li key={player.playerId} className={styles.inRoom}>
                  <Avatar avatar={player.avatar} size="s" dimmed={!player.connected} />
                  <span className={styles.inRoomName}>{nameOf(player)}</span>
                </li>
              ))}
            </ul>
            {gone.length > 0 && (
              <p className={styles.gone}>
                {t('end.gone', { count: gone.length, names: list(gone) })}
              </p>
            )}
          </section>
        )}
      </main>
      <footer className={styles.footer}>
        <span className={styles.closes}>{deletion ?? t('end.closes')}</span>
        {!room && (
          <button type="button" className={styles.leave} onClick={onLeave}>
            {t('sentGame.home')}
          </button>
        )}
      </footer>
      {played !== '' && (
        <FeedbackRequest
          key={sentGame?.id ?? gameId}
          experience={sentGame?.id ?? gameId}
          moment="game-end"
          ambience={room?.ambience ?? sentGame?.ambience ?? null}
          waits={supportInvited}
        />
      )}
      {onSendDilemma && (
        <SendDilemmaSheet
          open={choosing}
          onOpenChange={setChoosing}
          dilemmas={playedDilemmas}
          onChoose={onSendDilemma}
        />
      )}
      {inGame && (
        <ShareCardSheet
          open={sharing}
          onOpenChange={setSharing}
          title={anonymous ? t('card.groupTitle') : t('card.personalTitle')}
          content={card}
          fileName={anonymous ? 'thelever-grupo.png' : 'thelever-mi-partida.png'}
        >
          {anonymous ? (
            <p className={cardStyles.note}>{t('card.groupNote')}</p>
          ) : (
            named.length > 0 && (
              <label className={cardStyles.switch}>
                <span>{t('card.showNames', { names: list(named), count: named.length })}</span>
                <Switch
                  checked={showNames}
                  onChange={(event) => setShowNames(event.target.checked)}
                />
              </label>
            )
          )}
        </ShareCardSheet>
      )}
    </div>
  );
}
