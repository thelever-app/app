import type { LobbyRoundDto, RoomSettingsDto, RoundSettingsDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useAccount } from '../account/account-context.tsx';
import { SIGN_IN_PATH } from '../account/account-paths.ts';
import { signInFrom } from '../account/sign-in-screen.tsx';
import mascotWaiting from '../assets/brand/mascot-waiting.svg';
import { Avatar } from '../avatar/avatar.tsx';
import { AmbienceSummary } from '../components/ambience-summary.tsx';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { Icon } from '../components/icon.tsx';
import { VariantBadges } from '../components/variant-badges.tsx';
import { useLobby } from '../room/room-provider.tsx';
import { GameMenu } from '../game/game-menu.tsx';
import { PlayerMenuSheet } from '../game/player-menu-sheet.tsx';
import { ReportSheet } from '../game/report-sheet.tsx';
import { ReportThanks } from '../game/report-thanks.tsx';
import { useLeavingPlayers } from './leaving-players.ts';
import { ProfileSheet } from './profile-sheet.tsx';
import { JoinAnotherRoomCard } from './join-another-room-card.tsx';
import { shareInvitation, spelled } from './invitation.ts';
import { RoomPickRoundDilemmaSheet } from './pick-round-dilemma-sheet.tsx';
import { QrScreen } from './qr-screen.tsx';
import { CompromisingNotice } from './compromising-notice.tsx';
import { RoomSettingsSheet } from './room-settings-sheet.tsx';
import { dilemmaOf, roundNumbersByDilemma } from './rounds.ts';
import { DilemmaEditor } from '../my-dilemmas/dilemma-editor.tsx';
import type { SavedDilemma } from '../my-dilemmas/my-dilemmas.ts';
import { LobbyRounds, roundSettingsOf } from './lobby-rounds.tsx';
import picker from './pick-round-dilemma-sheet.module.css';
import styles from './lobby-screen.module.css';
import { useGoHome } from '../navigation/app-history.ts';

type Open =
  | { readonly sheet: 'none' | 'settings' | 'profile' | 'qr' }
  | { readonly sheet: 'menu' | 'report' | 'expel'; readonly playerId: string }
  | { readonly sheet: 'choose' | 'create'; readonly roundId: number }
  | { readonly sheet: 'edit'; readonly roundId: number; readonly dilemmaId: string };

/** The commands whose rejection the lobby explains above its action. */
const EXPLAINED = [
  'start-game',
  'change-profile',
  'change-settings',
  'change-rounds',
  'choose-round-dilemma',
  'clear-round-dilemma',
];

/** Where the sign-in brings the player back to create the dilemma of a new round. */
const CREATE_PARAM = 'create';

/** The round a sheet is open on, if it is open on one. */
function roundOf(open: Open): number | undefined {
  return 'roundId' in open ? open.roundId : undefined;
}

/** Whether another player put the dilemma of the round. */
function putByAnother(round: LobbyRoundDto | undefined): boolean {
  return round !== undefined && round.origin !== 'random' && round.putBy === 'another';
}

/**
 * The lobby: the code to invite with, the configuration, who is in the room and, for the host,
 * starting the game. What it shows comes from the server; each change goes back as a command.
 */
export function LobbyScreen() {
  const { t } = useTranslation();
  const say = t as unknown as Translate;
  const goHome = useGoHome();
  const { lobby, send, rejection } = useLobby();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { email } = useAccount();
  const signedIn = email !== undefined;
  const [open, setOpen] = useState<Open>({ sheet: 'none' });
  // One round unfolded at a time, and the categories of one shown.
  const [unfolded, setUnfolded] = useState<number | undefined>(undefined);
  const [expanded, setExpanded] = useState<number | undefined>(undefined);
  // The rounds another player filled while this player was on them, which say so until emptied.
  const [justTaken, setJustTaken] = useState<ReadonlySet<number>>(new Set());
  // Once the room has the round added, it unfolds: how many there were before adding it.
  const [addedAfter, setAddedAfter] = useState<number | undefined>(undefined);
  const [seenRounds, setSeenRounds] = useState(lobby.rounds);
  if (seenRounds !== lobby.rounds) {
    setSeenRounds(lobby.rounds);
    const onIt = (roundId: number) => unfolded === roundId || roundOf(open) === roundId;
    const taken = lobby.rounds.filter(
      (round) =>
        putByAnother(round) &&
        onIt(round.roundId) &&
        !putByAnother(seenRounds.find(({ roundId }) => roundId === round.roundId)),
    );
    if (taken.length > 0) {
      setJustTaken(new Set([...justTaken, ...taken.map(({ roundId }) => roundId)]));
      setUnfolded(taken[0]?.roundId);
      // The picker closes with it; the form of a new dilemma stays, so nothing written is lost.
      if (open.sheet === 'choose' && taken.some(({ roundId }) => roundId === open.roundId)) {
        setOpen({ sheet: 'none' });
      }
    }
  }
  if (addedAfter !== undefined && lobby.rounds.length > addedAfter) {
    setAddedAfter(undefined);
    setUnfolded(lobby.rounds.at(-1)?.roundId);
  }
  // Back from signing in to create the dilemma of a new round: its form, if it is still free. The
  // account is still being read by then, so the way back is what says the player has one.
  const creating = searchParams.get(CREATE_PARAM);
  const [arrived, setArrived] = useState(false);
  if (!arrived && creating !== null) {
    setArrived(true);
    const round = lobby.rounds.find(({ roundId }) => String(roundId) === creating);
    if (round && putByAnother(round)) {
      setJustTaken(new Set([...justTaken, round.roundId]));
      setUnfolded(round.roundId);
    } else if (round?.origin === 'new' && round.dilemma === null) {
      setUnfolded(round.roundId);
      setOpen({ sheet: 'create', roundId: round.roundId });
    }
  }
  useEffect(() => {
    if (creating !== null) setSearchParams({}, { replace: true });
  }, [creating, setSearchParams]);
  const [copied, setCopied] = useState(false);
  const { rows, gone } = useLeavingPlayers(lobby.players);
  const close = () => setOpen({ sheet: 'none' });
  const [thanked, setThanked] = useState(false);
  const hideThanks = useCallback(() => setThanked(false), []);
  const chosen =
    open.sheet === 'menu' || open.sheet === 'report'
      ? lobby.players.find((p) => p.playerId === open.playerId)
      : undefined;
  // In the lobby of a rematch, the first round whose categories have nothing new left to play.
  const exhaustedIndex = lobby.rounds.findIndex(
    (round) => round.origin === 'random' && round.withoutNewDilemmas,
  );
  const exhausted = exhaustedIndex === -1 ? undefined : exhaustedIndex + 1;
  const exhaustedRound = lobby.rounds[exhaustedIndex];

  const isHost = lobby.hostId === lobby.playerId;
  const host = lobby.players.find(({ playerId }) => playerId === lobby.hostId);
  const self = lobby.players.find(({ playerId }) => playerId === lobby.playerId);
  // The room says how many it needs, by its variant: the screen only counts what is missing.
  const missing = Math.max(0, lobby.minimumPlayers - lobby.players.length);
  // A dilemma about someone in the group needs more players than the game: the screen warns of it.
  const warnsOfTheGap =
    lobby.players.length < lobby.minimumPlayersForTheGap &&
    lobby.rounds.some((round) => round.origin !== 'random' && round.hasGap);
  const { settings } = lobby;
  // Whoever is not the host is told what compromising dilemmas are when they find them on: on
  // entering a room that has them, or when the host turns them on. What was on before is kept to
  // notice the change while the screen draws, with no effect.
  const [compromisingBefore, setCompromisingBefore] = useState(false);
  const [warned, setWarned] = useState(true);
  if (settings.compromisingDilemmas !== compromisingBefore) {
    setCompromisingBefore(settings.compromisingDilemmas);
    if (settings.compromisingDilemmas && !isHost) setWarned(false);
  }
  const leave = () => {
    // Out of the room: the others see them go, and they may join again.
    send({ type: 'leave-room' });
    goHome();
  };

  const share = async () => {
    const shared = await shareInvitation(lobby.code, t('lobby.shareText', { code: lobby.code }));
    if (shared === 'copied') setCopied(true);
  };

  const expelled =
    open.sheet === 'expel' && lobby.players.find((p) => p.playerId === open.playerId);
  // Only while the round is still specific and nobody else filled it.
  const choosing =
    open.sheet === 'choose'
      ? lobby.rounds.find(
          (round) =>
            round.roundId === open.roundId &&
            round.origin === 'specific' &&
            round.putBy !== 'another',
        )
      : undefined;
  const numberOf = (roundId: number) =>
    lobby.rounds.findIndex((round) => round.roundId === roundId) + 1;
  const changeRounds = (rounds: RoundSettingsDto[]) => send({ type: 'change-rounds', rounds });
  const signInFor = (search: string) =>
    void navigate(SIGN_IN_PATH, { state: signInFrom(pathname, search) });
  // A specific round without dilemmas of the player becomes a new one, and its form opens.
  const createInstead = (roundId: number) => {
    changeRounds(
      roundSettingsOf(lobby.rounds).map((round) =>
        round.id === roundId ? { id: roundId, origin: 'new' } : round,
      ),
    );
    setOpen({ sheet: 'create', roundId });
  };
  const created = (roundId: number, { dilemmaId, status }: SavedDilemma) => {
    setOpen({ sheet: 'none' });
    const round = lobby.rounds.find((candidate) => candidate.roundId === roundId);
    if (putByAnother(round)) {
      setJustTaken(new Set([...justTaken, roundId]));
      setUnfolded(roundId);
    } else if (status === 'approved' && round && round.origin !== 'random') {
      // In review, it waits for the team in «Mis dilemas»: the round stays free for another one.
      send({ type: 'choose-round-dilemma', roundId, dilemmaId });
    }
  };

  return (
    <div className={styles.screen}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <span className={styles.signage}>{t('lobby.codeLabel')}</span>
          <GameMenu onLeave={leave} leaveLabel={t('lobby.leave')} />
        </div>
        <p className={styles.code} aria-label={spelled(lobby.code)} data-testid="room-code">
          {lobby.code}
        </p>
        <div className={styles.shareRow}>
          <button type="button" className={styles.share} onClick={() => void share()}>
            <Icon name="iosShare" size={20} />
            {copied ? t('lobby.copied') : t('lobby.share')}
          </button>
          <button type="button" className={styles.qr} onClick={() => setOpen({ sheet: 'qr' })}>
            <Icon name="qrCode" size={20} />
            {t('lobby.showQr')}
          </button>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.summary} aria-label={t('settings.title')}>
          <AmbienceSummary
            ambience={lobby.ambience}
            testId="room-ambience"
            badges={<VariantBadges variant={settings.variant} />}
            aside={
              isHost ? (
                <button
                  type="button"
                  className={styles.configure}
                  onClick={() => setOpen({ sheet: 'settings' })}
                >
                  <Icon name="tune" size={20} />
                  {t('lobby.configure')}
                </button>
              ) : (
                t('lobby.ambience')
              )
            }
          />
          <div className={styles.divider} />
          <div className={styles.variant}>
            <Icon
              name={settings.variant === 'nominal' ? 'visibility' : 'visibilityOff'}
              size={22}
            />
            <p className={styles.variantText}>
              <strong>{t(`variant.${settings.variant}.name`)}</strong>{' '}
              {t(`variant.${settings.variant}.text`)}
            </p>
          </div>
          {settings.compromisingDilemmas && (
            <div className={styles.variant}>
              <Icon name="heartBroken" size={22} />
              <p className={styles.variantText}>
                <strong>{t('lobby.compromising.name')}</strong> {t('lobby.compromising.text')}
              </p>
            </div>
          )}
          {settings.adultsOnly && (
            <div className={styles.variant}>
              <Icon name="adultsOnly" size={22} />
              <p className={styles.variantText}>
                <strong>{t('lobby.adults.name')}</strong> {t('lobby.adults.text')}
              </p>
            </div>
          )}
          <div className={styles.divider} />
          <p className={styles.muted} data-testid="room-settings">
            {summaryOf(settings, say)}
          </p>
        </section>

        <section className={styles.players} aria-labelledby="players-in-room">
          <h2 id="players-in-room" className={styles.signage}>
            {t('lobby.players', { count: lobby.players.length })}
          </h2>
          <ul className={styles.playerList}>
            {rows.map(({ player, leaving }) => {
              if (leaving) {
                return (
                  <li
                    key={player.playerId}
                    className={styles.leaving}
                    data-leaving
                    aria-hidden="true"
                    onAnimationEnd={(event) => {
                      // Only its own animation: one of something inside the row bubbles up too.
                      if (event.target === event.currentTarget) gone(player.playerId);
                    }}
                  >
                    <div className={styles.player}>
                      <Avatar avatar={player.avatar} />
                      <span className={styles.playerName}>{player.nickname}</span>
                    </div>
                  </li>
                );
              }
              const isSelf = player.playerId === lobby.playerId;
              const name = isSelf ? t('lobby.you', { name: player.nickname }) : player.nickname;
              const action = isSelf
                ? () => setOpen({ sheet: 'profile' })
                : () => setOpen({ sheet: 'menu', playerId: player.playerId });
              const label = isSelf
                ? t('lobby.toChangeProfile', { name: player.nickname })
                : t('playerMenu.open', { name: player.nickname });
              const content = (
                <>
                  <span className={isSelf ? styles.ownAvatar : undefined}>
                    <Avatar avatar={player.avatar} dimmed={!player.connected} />
                  </span>
                  <span className={styles.playerName}>
                    {name}
                    {isSelf && (
                      <span className={styles.editMark} data-edit-mark aria-hidden="true">
                        <Icon name="edit" size={16} />
                      </span>
                    )}
                  </span>
                  {player.playerId === lobby.hostId && (
                    <span className={styles.tag}>{t('lobby.host')}</span>
                  )}
                </>
              );
              return (
                <li
                  key={player.playerId}
                  className={styles.joining}
                  data-player-id={player.playerId}
                  data-nickname={player.nickname}
                >
                  {action ? (
                    <button
                      type="button"
                      className={styles.playerButton}
                      aria-label={label}
                      onClick={action}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className={styles.player}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {missing > 0 && (
          <p className={styles.waiting}>
            <img src={mascotWaiting} alt="" width={64} height={64} />
            {t('lobby.waiting')}
          </p>
        )}

        {/* Someone else of the group created a room too: the host alone goes to it. */}
        {isHost && lobby.players.length === 1 && (
          <JoinAnotherRoomCard leavingRoomId={lobby.roomId} />
        )}

        <LobbyRounds
          lobby={lobby}
          isHost={isHost}
          signedIn={signedIn}
          unfolded={unfolded}
          onUnfold={setUnfolded}
          expanded={expanded}
          onExpand={setExpanded}
          justTaken={
            new Set(
              [...justTaken].filter((roundId) =>
                putByAnother(lobby.rounds.find((round) => round.roundId === roundId)),
              ),
            )
          }
          onChange={changeRounds}
          onAdd={(rounds) => {
            setAddedAfter(lobby.rounds.length);
            changeRounds(rounds);
          }}
          onPick={(roundId) => setOpen({ sheet: 'choose', roundId })}
          onCreate={(roundId) => setOpen({ sheet: 'create', roundId })}
          onEdit={(roundId, dilemmaId) => setOpen({ sheet: 'edit', roundId, dilemmaId })}
          onSignIn={(roundId) => signInFor(`?${CREATE_PARAM}=${roundId}`)}
          onEmpty={(roundId) => send({ type: 'clear-round-dilemma', roundId })}
        />
        {warnsOfTheGap && (
          <p role="status" className={styles.gapWarning}>
            <Icon name="personPin" size={22} />
            <span>
              <strong className={styles.gapWarningTitle}>{t('lobby.gapWarningTitle')}</strong>{' '}
              {t('lobby.gapWarning', { minimum: lobby.minimumPlayersForTheGap })}
            </span>
          </p>
        )}
        {exhausted !== undefined && exhaustedRound && (
          <p role="status" className={styles.gapWarning} data-testid="rounds-without-new-dilemmas">
            <Icon name="warning" size={22} />
            <span className={styles.noticeText}>
              <span>{t('lobby.noNewDilemmasNotice', { round: exhausted })}</span>
              <button
                type="button"
                className={styles.change}
                onClick={() => {
                  setUnfolded(exhaustedRound.roundId);
                  setExpanded(exhaustedRound.roundId);
                }}
              >
                {t('lobby.changeCategories')}
              </button>
            </span>
          </p>
        )}
      </main>

      <footer className={styles.footer}>
        {rejection?.command && EXPLAINED.includes(rejection.command) && (
          <p role="alert" className={styles.rejection}>
            {t(`roomErrors.${rejection.code}`, { defaultValue: t('roomErrors.unknown') })}
          </p>
        )}
        {isHost ? (
          <button
            type="button"
            className={styles.start}
            disabled={missing > 0}
            onClick={() => send({ type: 'start-game' })}
          >
            {missing > 0 ? t('lobby.missing', { count: missing }) : t('lobby.start')}
          </button>
        ) : (
          <p className={styles.guestWait}>{t('lobby.guestWait', { host: host?.nickname ?? '' })}</p>
        )}
      </footer>

      {open.sheet === 'settings' && lobby.ambiences && (
        <RoomSettingsSheet
          settings={settings}
          ambience={lobby.ambience}
          hasPlayerUnderEighteen={lobby.hasPlayerUnderEighteen}
          onSave={(changes) => send({ type: 'change-settings', changes })}
          ambiences={lobby.ambiences}
          onClose={close}
        />
      )}
      {!warned && <CompromisingNotice onUnderstood={() => setWarned(true)} onLeave={leave} />}
      {choosing && (
        <RoomPickRoundDilemmaSheet
          roomId={lobby.roomId}
          roundNumber={lobby.rounds.indexOf(choosing) + 1}
          current={dilemmaOf(choosing)?.dilemmaId}
          taken={roundNumbersByDilemma(
            lobby.rounds.map((round) =>
              round === choosing ? undefined : dilemmaOf(round)?.dilemmaId,
            ),
          )}
          onPick={({ dilemmaId }) =>
            send({ type: 'choose-round-dilemma', roundId: choosing.roundId, dilemmaId })
          }
          onClose={close}
          mine={{
            signedIn,
            onCreate: () => createInstead(choosing.roundId),
            onSignIn: () => signInFor(''),
          }}
        />
      )}
      {(open.sheet === 'create' || open.sheet === 'edit') && (
        <Dialog.Root open onOpenChange={(next) => !next && close()}>
          <Dialog.Portal>
            <Dialog.Overlay className={picker.overlay} />
            <Dialog.Content className={picker.screen} aria-describedby={undefined}>
              {/* The form heads itself; the dialog only needs its name. */}
              <Dialog.Title asChild>
                <span className={styles.hidden}>
                  {open.sheet === 'create'
                    ? t('myDilemmas.editor.newTitle')
                    : t('myDilemmas.editor.editTitle')}
                </span>
              </Dialog.Title>
              <div className={styles.editor}>
                <DilemmaEditor
                  editing={open.sheet === 'edit' ? open.dilemmaId : undefined}
                  round={numberOf(open.roundId)}
                  onBack={close}
                  onSaved={(saved) =>
                    open.sheet === 'create' ? created(open.roundId, saved) : close()
                  }
                />
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
      {open.sheet === 'profile' && self && (
        <ProfileSheet
          current={self}
          others={{ room: lobby.players.filter(({ playerId }) => playerId !== lobby.playerId) }}
          onSave={({ nickname, avatar: { face, hair, color } }) =>
            send({ type: 'change-profile', nickname, face, hair, color })
          }
          onClose={close}
        />
      )}
      {open.sheet === 'menu' && chosen && (
        <PlayerMenuSheet
          nickname={chosen.nickname}
          onReport={() => setOpen({ sheet: 'report', playerId: chosen.playerId })}
          onExpel={
            isHost ? () => setOpen({ sheet: 'expel', playerId: chosen.playerId }) : undefined
          }
          onClose={close}
        />
      )}
      {open.sheet === 'report' && chosen && (
        <ReportSheet
          target={{ kind: 'nickname', nickname: chosen.nickname }}
          open
          onOpenChange={(next) => !next && close()}
          onSend={(reason, comment) => {
            send({
              type: 'report-nickname',
              playerId: chosen.playerId,
              reason,
              ...(comment.trim() && { comment: comment.trim() }),
            });
            setThanked(true);
            close();
          }}
        />
      )}
      {thanked && <ReportThanks onDone={hideThanks} />}
      {expelled && (
        <ConfirmDialog
          open
          onOpenChange={(next) => !next && close()}
          title={t('expel.title', { name: expelled.nickname })}
          text={t('expel.text')}
          avatar={expelled.avatar}
          confirm={t('expel.confirm')}
          onConfirm={() => {
            send({ type: 'expel-player', playerId: expelled.playerId });
            close();
          }}
          cancel={t('expel.cancel')}
        />
      )}
      {open.sheet === 'qr' && <QrScreen code={lobby.code} onClose={close} />}
    </div>
  );
}

/** The translation of a key, as the helpers of the lobby use it. */
type Translate = (key: string, options?: Readonly<Record<string, unknown>>) => string;

/** «60 s por dilema». */
function summaryOf(settings: RoomSettingsDto, t: Translate): string {
  return t('lobby.summary', { seconds: settings.timePerDilemmaSeconds });
}
