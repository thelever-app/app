import type { AvatarDto, ReportReasonDto, SentGameDto } from '@thelever-app/protocol';
import { type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { AmbienceSummary } from '../components/ambience-summary.tsx';
import { Icon } from '../components/icon.tsx';
import { RefusalScreen } from '../components/refusal-screen.tsx';
import { ScreenHeader } from '../components/screen-header.tsx';
import { StatusScreen } from '../components/status-screen.tsx';
import type { Shared } from '../game/game-menu.tsx';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import type { AnswerDraft } from '../room/room-provider.tsx';
import { DilemmaScreen } from '../screens/dilemma-screen.tsx';
import screen from '../screens/screen.module.css';
import { type Leaving, LeaveSheet } from './leave-sheet.tsx';
import { SentPeople, StatusAction, StatusCaption } from './sent-status.tsx';
import { type ClaimedSentGame, predictedOutOf, sentPlayOf } from './sent-game-view.ts';
import styles from './sent-game-screens.module.css';

/**
 * «¿Quién eres?»: whose game it is, what it plays, and the nicknames the sender wrote; the ones
 * already chosen cannot be chosen again. Whoever chooses one may change the avatar it came with.
 * Choosing one is for good, on this device, and it also takes saying that they will not play. Once
 * the game has closed, it says so, and choosing a nickname leads to the result, with no avatar to
 * change.
 */
export function WhoAreYouScreen({
  game,
  claimedMeanwhile,
  onClaim,
  onSitOut,
  onHome,
}: {
  readonly game: SentGameDto;
  /** Someone else chose the nickname at the same moment: the device chooses another. */
  readonly claimedMeanwhile: boolean;
  readonly onClaim: (memberId: string, avatar: AvatarDto) => Promise<void>;
  /** They are that member, and will not play. */
  readonly onSitOut: (memberId: string, avatar: AvatarDto) => Promise<void>;
  readonly onHome: () => void;
}) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<string>();
  // The avatar the chosen member starts with: theirs, until the device changes it.
  const [avatar, setAvatar] = useState<AvatarDto>();
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [sittingOut, setSittingOut] = useState(false);
  const { settings } = game;
  const anonymous = settings.variant === 'anonymous';
  const notes = [
    anonymous
      ? (['visibilityOff', 'anonymousLead', 'anonymousText'] as const)
      : (['visibility', 'nominalLead', 'nominalText'] as const),
    ...(settings.adultsOnly ? [['adultsOnly', 'adultsLead', 'adultsText'] as const] : []),
    ...(settings.compromisingDilemmas
      ? [['heartBroken', 'compromisingLead', 'compromisingText'] as const]
      : []),
  ];
  const available = chosen !== undefined && !claiming;
  const claim = (onChosen: typeof onClaim) => {
    if (chosen === undefined || !avatar) return;
    setClaiming(true);
    void onChosen(chosen, avatar).finally(() => {
      setClaiming(false);
      setChosen(undefined);
      setAvatar(undefined);
    });
  };
  const gameOf = t(game.closed ? 'sentGame.who.gameOfClosed' : 'sentGame.who.gameOf', {
    sender: game.sender.nickname,
  });
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <ScreenHeader back={onHome} backLabel={t('sentGame.home')} />
      <main className={styles.main} tabIndex={0}>
        <div className={styles.game}>
          {game.name === null ? (
            <h1 className={styles.eyebrow}>{gameOf}</h1>
          ) : (
            <>
              <p className={styles.eyebrow}>{gameOf}</p>
              <h1 className={styles.gameName}>{game.name}</h1>
            </>
          )}
          <div className={styles.ambience}>
            <AmbienceSummary ambience={settings.ambience} />
          </div>
          {notes.map(([icon, lead, text]) => (
            <p key={lead} className={styles.note}>
              <Icon name={icon} size={20} />
              <span>
                <strong>{t(`sentGame.who.${lead}`)}</strong> {t(`sentGame.who.${text}`)}
              </span>
            </p>
          ))}
        </div>
        <fieldset className={styles.question}>
          <legend className={styles.legend}>{t('sentGame.who.question')}</legend>
          {claimedMeanwhile && (
            <p role="alert" className={styles.alert}>
              {t('sentGame.who.claimedMeanwhile')}
            </p>
          )}
          <div role="radiogroup" aria-label={t('sentGame.who.question')} className={styles.members}>
            {game.members.map((member) => (
              <button
                key={member.memberId}
                type="button"
                role="radio"
                aria-checked={chosen === member.memberId}
                aria-label={
                  member.claimed ? t('sentGame.who.taken', { name: member.nickname }) : undefined
                }
                disabled={member.claimed}
                className={styles.member}
                onClick={() => {
                  setChosen(member.memberId);
                  setAvatar(member.avatar);
                }}
              >
                <Avatar
                  avatar={chosen === member.memberId && avatar ? avatar : member.avatar}
                  size="s"
                  dimmed={member.claimed}
                />
                {member.nickname}
                {member.claimed && (
                  <span aria-hidden="true" className={styles.takenBadge}>
                    {t('sentGame.who.takenBadge')}
                  </span>
                )}
              </button>
            ))}
          </div>
        </fieldset>
        {chosen !== undefined && avatar && !game.closed && (
          <div className={styles.yourAvatar}>
            <AvatarButton avatar={avatar} onClick={() => setPickingAvatar(true)} />
            <p className={styles.yourAvatarText}>{t('sentGame.who.yourAvatar')}</p>
          </div>
        )}
      </main>
      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.primary}
          disabled={!available}
          onClick={() => claim(onClaim)}
        >
          {chosen === undefined
            ? t('sentGame.who.missing')
            : t(game.closed ? 'sentGame.who.seeResult' : 'sentGame.who.start')}
        </button>
        {chosen !== undefined && !game.closed && (
          <button
            type="button"
            className={styles.secondary}
            disabled={!available}
            onClick={() => setSittingOut(true)}
          >
            {t('gameMenu.sitOut')}
          </button>
        )}
      </footer>
      {sittingOut && (
        <LeaveSheet
          leaving={{ kind: 'sit-out' }}
          onConfirm={() => claim(onSitOut)}
          onClose={() => setSittingOut(false)}
        />
      )}
      {pickingAvatar && avatar && (
        <AvatarPickerSheet
          current={avatar}
          taken={[]}
          onChoose={setAvatar}
          onClose={() => setPickingAvatar(false)}
        />
      )}
    </div>
  );
}

/**
 * The dilemma of a sent game at that position, as in a room without its time, its group nor its
 * code: each member answers at their own pace. The answer goes complete, once the member confirms
 * it: a sent game keeps no half answers. From the menu, the member lets go of a nickname they have
 * not played with, or sits out, each once confirmed. While changing the answers, the strip says so
 * and the menu goes back to «Has terminado».
 */
export function SentPlayScreen({
  game,
  position,
  onAnswer,
  onReport,
  onSkip,
  onShareLink,
  onLetGoOfNickname,
  onSitOut,
  onStopChanging,
  onManage,
  onHome,
}: {
  readonly game: ClaimedSentGame;
  readonly position: number;
  readonly onAnswer: (answer: AnswerDraft) => void;
  readonly onReport: (
    dilemmaId: string,
    reason: ReportReasonDto,
    comment: string,
  ) => void | Promise<unknown>;
  readonly onSkip: (dilemmaId: string) => void;
  readonly onShareLink: () => Promise<Shared>;
  readonly onLetGoOfNickname: () => void;
  /** None while the member changes the answers: they have nothing left to sit out of. */
  readonly onSitOut: (() => void) | undefined;
  /** Only while the member changes the answers: back to «Has terminado», with what they changed. */
  readonly onStopChanging: (() => void) | undefined;
  /** Only for the sender. */
  readonly onManage: (() => void) | undefined;
  readonly onHome: () => void;
}) {
  const { t } = useTranslation();
  // What the screen holds of the answer until the member confirms it; only then does it go.
  const held = useRef<AnswerDraft>(undefined);
  const [leaving, setLeaving] = useState<Leaving>();
  const last = position === game.dilemmaCount - 1;
  const nickname = game.members.find(({ memberId }) => memberId === game.you.memberId)!.nickname;
  const outOf = predictedOutOf(game, position);
  return (
    <>
      {leaving && (
        <LeaveSheet
          leaving={leaving}
          onConfirm={
            leaving.kind === 'let-go' ? onLetGoOfNickname : (onSitOut ?? (() => undefined))
          }
          onClose={() => setLeaving(undefined)}
        />
      )}
      <DilemmaScreen
        key={position}
        game={sentPlayOf(game, position)}
        onAnswer={(answer) => {
          held.current = answer;
        }}
        onDone={() => {
          if (held.current) onAnswer(held.current);
        }}
        onReport={onReport}
        onSkip={onSkip}
        onShareLink={onShareLink}
        nextLabel={last ? t('sentGame.play.finish') : t('sentGame.play.next')}
        letGoOfNickname={
          game.you.canLetGoOfNickname
            ? { nickname, onSelect: () => setLeaving({ kind: 'let-go', nickname }) }
            : undefined
        }
        onSitOut={onSitOut && (() => setLeaving({ kind: 'sit-out' }))}
        onStopChanging={onStopChanging}
        onManage={onManage}
        onHome={onHome}
        label={
          onStopChanging &&
          t('sentGame.play.changing', { position: position + 1, total: game.dilemmaCount })
        }
        predictNote={outOf && t('sentGame.play.predictsSome', outOf)}
      />
    </>
  );
}

/** «Recordar al grupo», which says so when the link was copied instead, there being no share sheet. */
function RemindAction({ onRemind }: { readonly onRemind: () => Promise<Shared> }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <StatusAction
      kind="primary"
      icon="iosShare"
      label={copied ? t('gameMenu.copied') : t('sentGame.finished.remind')}
      onClick={() => void onRemind().then((shared) => setCopied(shared === 'copied'))}
    />
  );
}

/** «Has terminado»: who is still missing, a reminder to the group, and changing the answers. */
export function FinishedScreen({
  header,
  game,
  text,
  onRemind,
  onChange,
}: {
  readonly header: ReactNode;
  readonly game: ClaimedSentGame;
  /** When the result comes out. */
  readonly text: string;
  readonly onRemind: () => Promise<Shared>;
  readonly onChange: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  return (
    <StatusScreen
      header={header}
      title={t('sentGame.finished.title')}
      text={text}
      footer={
        <>
          <RemindAction onRemind={onRemind} />
          {onChange && (
            <>
              <StatusAction
                kind="secondary"
                label={t('sentGame.finished.change')}
                onClick={onChange}
              />
              <StatusCaption>{t('sentGame.finished.changeCaption')}</StatusCaption>
            </>
          )}
        </>
      }
    >
      <SentPeople members={game.members} youId={game.you.memberId} />
    </StatusScreen>
  );
}

/**
 * «No juegas esta partida»: who is still missing, a reminder to the group, and playing again; or,
 * for whoever the sender stopped waiting for, «El grupo ya no te espera», where playing again is
 * the only way on.
 */
export function SittingOutScreen({
  header,
  game,
  text,
  onRemind,
  onPlayAgain,
}: {
  readonly header: ReactNode;
  readonly game: ClaimedSentGame;
  /** When the result comes out. */
  readonly text: string;
  readonly onRemind: () => Promise<Shared>;
  readonly onPlayAgain: () => void;
}) {
  const { t } = useTranslation();
  const { stoppedWaiting } = game.you;
  return (
    <StatusScreen
      header={header}
      title={stoppedWaiting ? t('sentGame.notWaited.title') : t('sentGame.sittingOut.title')}
      text={text}
      footer={
        stoppedWaiting ? (
          <StatusAction
            kind="primary"
            label={t('sentGame.sittingOut.playAgain')}
            onClick={onPlayAgain}
          />
        ) : (
          <>
            <RemindAction onRemind={onRemind} />
            <StatusAction
              kind="secondary"
              label={t('sentGame.sittingOut.playAgain')}
              onClick={onPlayAgain}
            />
          </>
        )
      }
    >
      <SentPeople members={game.members} youId={game.you.memberId} />
    </StatusScreen>
  );
}

/** «Ya está el resultado»: the game closed on the member; they tell the group, then see it. */
export function LastScreen({
  header,
  game,
  onNotify,
  onSee,
}: {
  readonly header: ReactNode;
  readonly game: ClaimedSentGame;
  readonly onNotify: () => void;
  readonly onSee: () => void;
}) {
  const { t } = useTranslation();
  const everyone = game.members.every(({ finished, sittingOut }) => finished && !sittingOut);
  return (
    <StatusScreen
      header={header}
      title={t('sentGame.last.title')}
      text={everyone ? t('sentGame.last.text') : t('sentGame.last.textClosed')}
      footer={
        <>
          <StatusAction
            kind="primary"
            icon="iosShare"
            label={t('sentGame.last.notify')}
            onClick={onNotify}
          />
          <StatusAction kind="secondary" label={t('sentGame.last.see')} onClick={onSee} />
        </>
      }
    >
      <SentPeople
        members={game.members.filter(({ finished }) => finished)}
        youId={game.you.memberId}
      />
    </StatusScreen>
  );
}

/** The sent game cannot be opened here: it is gone, every nickname is taken, or it is for adults. */
export function SentGameRefusal({
  reason,
  onHome,
}: {
  readonly reason: 'gone' | 'taken' | 'adults';
  readonly onHome: () => void;
}) {
  const { t } = useTranslation();
  return (
    <RefusalScreen
      onBack={onHome}
      backLabel={t('sentGame.home')}
      title={t(`sentGame.errors.${reason}.title`)}
      text={t(`sentGame.errors.${reason}.text`)}
      action={{ label: t('sentGame.home'), onClick: onHome }}
    />
  );
}

/** The sent game could not be asked for: the way back, and trying again. */
export function SentGameFailed({
  onHome,
  onRetry,
}: {
  readonly onHome: () => void;
  readonly onRetry: () => void;
}) {
  const { t } = useTranslation();
  return (
    <RefusalScreen
      onBack={onHome}
      backLabel={t('sentGame.home')}
      title={t('sentGame.errors.failed.title')}
      text={t('sentGame.errors.failed.text')}
      action={{ label: t('sentGame.errors.retry'), onClick: onRetry }}
    />
  );
}
