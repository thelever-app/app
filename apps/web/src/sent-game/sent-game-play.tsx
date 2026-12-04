import type { AvatarDto, ReportReasonDto, SentGameDto } from '@thelever-app/protocol';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import doubtingAtTrackEnd from '../assets/brand/doubting-at-track-end.svg?inline';
import { Avatar } from '../avatar/avatar.tsx';
import { AvatarButton } from '../avatar/avatar-button.tsx';
import { Icon } from '../components/icon.tsx';
import { VariantBadges } from '../components/variant-badges.tsx';
import type { Shared } from '../game/game-menu.tsx';
import { AMBIENCE_ICONS } from '../lobby/ambiences.ts';
import { AvatarPickerSheet } from '../lobby/avatar-picker-sheet.tsx';
import type { AnswerDraft } from '../room/room-provider.tsx';
import { DilemmaScreen } from '../screens/dilemma-screen.tsx';
import refusal from '../screens/join-refusal.module.css';
import screen from '../screens/screen.module.css';
import { type Leaving, LeaveSheet } from './leave-sheet.tsx';
import { SentSummary } from './send-screen.tsx';
import sendStyles from './send-screen.module.css';
import { type ClaimedSentGame, predictedOutOf, sentPlayOf } from './sent-game-view.ts';
import styles from './sent-game-screens.module.css';

/**
 * «¿Quién eres?»: whose game it is, what it plays, and the nicknames the sender wrote; the ones
 * already chosen cannot be chosen again. Whoever chooses one may change the avatar it came with.
 * Choosing one is for good, on this device. Once the game has closed, it says so, and choosing a
 * nickname leads to the result, with no avatar to change.
 */
export function WhoAreYouScreen({
  game,
  claimedMeanwhile,
  onClaim,
  onHome,
}: {
  readonly game: SentGameDto;
  /** Someone else chose the nickname at the same moment: the device chooses another. */
  readonly claimedMeanwhile: boolean;
  readonly onClaim: (memberId: string, avatar: AvatarDto) => Promise<void>;
  readonly onHome: () => void;
}) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<string>();
  // The avatar the chosen member starts with: theirs, until the device changes it.
  const [avatar, setAvatar] = useState<AvatarDto>();
  const [pickingAvatar, setPickingAvatar] = useState(false);
  const [claiming, setClaiming] = useState(false);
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
  const gameOf = t(game.closed ? 'sentGame.who.gameOfClosed' : 'sentGame.who.gameOf', {
    sender: game.sender.nickname,
  });
  return (
    <div className={screen.screen}>
      <div className={styles.screen}>
        <button
          type="button"
          className={styles.back}
          aria-label={t('sentGame.home')}
          onClick={onHome}
        >
          <Icon name="arrowBack" />
        </button>
        <div className={styles.game}>
          {game.name === null ? (
            <h1 className={styles.eyebrow}>{gameOf}</h1>
          ) : (
            <>
              <span className={styles.eyebrow}>{gameOf}</span>
              <h1 className={styles.gameName}>{game.name}</h1>
            </>
          )}
          <p className={styles.ambience}>
            <Icon name={AMBIENCE_ICONS[settings.ambience]} size={22} />
            <span className={styles.ambienceName}>{t(`ambience.${settings.ambience}.name`)}</span>
            <VariantBadges variant={settings.variant} withAnonymous />
            <span className={styles.ambienceLabel}>{t('sentGame.who.ambience')}</span>
          </p>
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
                {member.claimed
                  ? t('sentGame.who.taken', { name: member.nickname })
                  : member.nickname}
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
        <div className={styles.spacer} />
        <button
          type="button"
          className={sendStyles.primary}
          disabled={!available}
          onClick={() => {
            if (chosen === undefined || !avatar) return;
            setClaiming(true);
            void onClaim(chosen, avatar).finally(() => {
              setClaiming(false);
              setChosen(undefined);
              setAvatar(undefined);
            });
          }}
        >
          {chosen === undefined
            ? t('sentGame.who.missing')
            : t(game.closed ? 'sentGame.who.seeResult' : 'sentGame.who.start')}
        </button>
        {pickingAvatar && avatar && (
          <AvatarPickerSheet
            current={avatar}
            taken={[]}
            onChoose={setAvatar}
            onClose={() => setPickingAvatar(false)}
          />
        )}
      </div>
    </div>
  );
}

/**
 * The dilemma of a sent game at that position, as in a room without its time, its group nor its
 * code: each member answers at their own pace. The answer goes complete, once the member confirms
 * it: a sent game keeps no half answers. From the menu, the member lets go of a nickname they have
 * not played with, or sits out, each once confirmed.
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
  onManage,
  onHome,
}: {
  readonly game: ClaimedSentGame;
  readonly position: number;
  readonly onAnswer: (answer: AnswerDraft) => void;
  readonly onReport: (dilemmaId: string, reason: ReportReasonDto, comment: string) => void;
  readonly onSkip: (dilemmaId: string) => void;
  readonly onShareLink: () => Promise<Shared>;
  readonly onLetGoOfNickname: () => void;
  /** None while the member changes the answers: they have nothing left to sit out of. */
  readonly onSitOut: (() => void) | undefined;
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
        onManage={onManage}
        onHome={onHome}
        predictNote={outOf && t('sentGame.play.predictsSome', outOf)}
      />
    </>
  );
}

/** The bar at the top of a screen out of the dilemmas: back to the start of the app. */
function CloseHeader({
  onHome,
  onManage,
}: {
  readonly onHome: () => void;
  /** Only for the sender of a game still open: who is missing, taking out, closing it now. */
  readonly onManage?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  return (
    <header className={sendStyles.header}>
      <div className={sendStyles.top}>
        <button
          type="button"
          className={sendStyles.iconButton}
          aria-label={t('sentGame.home')}
          onClick={onHome}
        >
          <Icon name="close" />
        </button>
        {onManage && (
          <button type="button" className={styles.manage} onClick={onManage}>
            <Icon name="tune" size={22} />
            {t('sentGame.manage.open')}
          </button>
        )}
      </div>
    </header>
  );
}

/** «Has terminado»: who is still missing, a reminder to the group, and changing the answers. */
export function FinishedScreen({
  game,
  text,
  summary,
  onRemind,
  onChange,
  onHome,
  onManage,
}: {
  readonly game: SentGameDto;
  /** When the result comes out. */
  readonly text: string;
  /** What it plays: «Clásica · 5 dilemas». */
  readonly summary: string;
  readonly onRemind: () => void;
  readonly onChange: (() => void) | undefined;
  readonly onHome: () => void;
  readonly onManage?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <CloseHeader onHome={onHome} onManage={onManage} />
      <main className={sendStyles.main} tabIndex={0}>
        <SentSummary
          icon="check"
          title={t('sentGame.finished.title')}
          text={text}
          missing={game.members.filter(({ finished }) => !finished).map(({ nickname }) => nickname)}
          summary={summary}
          you={game.members.find(({ memberId }) => memberId === game.you?.memberId)?.nickname}
        />
      </main>
      <footer className={sendStyles.footer}>
        <button type="button" className={sendStyles.primary} onClick={onRemind}>
          <Icon name="iosShare" size={20} />
          {t('sentGame.finished.remind')}
        </button>
        {onChange && (
          <button type="button" className={sendStyles.secondary} onClick={onChange}>
            {t('sentGame.finished.change')}
          </button>
        )}
      </footer>
    </div>
  );
}

/**
 * «No juegas esta partida»: who is still missing, a reminder to the group, and playing again; or,
 * for whoever the sender took out, «Ana te ha sacado de la partida», who cannot play again.
 */
export function SittingOutScreen({
  game,
  text,
  summary,
  takenOut,
  onRemind,
  onPlayAgain,
  onHome,
  onManage,
}: {
  readonly game: SentGameDto;
  /** When the result comes out. */
  readonly text: string;
  /** What it plays: «Clásica · 5 dilemas». */
  readonly summary: string;
  /** Whether the sender took them out. */
  readonly takenOut: boolean;
  readonly onRemind: () => void;
  readonly onPlayAgain: () => void;
  readonly onHome: () => void;
  readonly onManage?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <CloseHeader onHome={onHome} onManage={onManage} />
      <main className={sendStyles.main} tabIndex={0}>
        <SentSummary
          icon="doNotDisturbOn"
          title={
            takenOut
              ? t('sentGame.takenOut.title', { sender: game.sender.nickname })
              : t('sentGame.sittingOut.title')
          }
          text={text}
          missing={game.members.filter(({ finished }) => !finished).map(({ nickname }) => nickname)}
          summary={summary}
          you={game.members.find(({ memberId }) => memberId === game.you?.memberId)?.nickname}
        />
      </main>
      {!takenOut && (
        <footer className={sendStyles.footer}>
          <button type="button" className={sendStyles.primary} onClick={onRemind}>
            <Icon name="iosShare" size={20} />
            {t('sentGame.finished.remind')}
          </button>
          <button type="button" className={sendStyles.secondary} onClick={onPlayAgain}>
            {t('sentGame.sittingOut.playAgain')}
          </button>
        </footer>
      )}
    </div>
  );
}

/** «Ya está el resultado»: the member's answer closed the game; they tell the group, then see it. */
export function LastScreen({
  onNotify,
  onSee,
  onHome,
}: {
  readonly onNotify: () => void;
  readonly onSee: () => void;
  readonly onHome: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className={`${screen.screen} ${screen.fixed}`}>
      <CloseHeader onHome={onHome} />
      <main className={sendStyles.main} tabIndex={0}>
        <span aria-hidden="true" className={sendStyles.badge}>
          <Icon name="check" size={28} />
        </span>
        <h1 className={sendStyles.statusTitle}>{t('sentGame.last.title')}</h1>
      </main>
      <footer className={sendStyles.footer}>
        <button type="button" className={sendStyles.primary} onClick={onNotify}>
          <Icon name="iosShare" size={20} />
          {t('sentGame.last.notify')}
        </button>
        <button type="button" className={sendStyles.secondary} onClick={onSee}>
          {t('sentGame.last.see')}
        </button>
      </footer>
    </div>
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
    <div className={screen.screen}>
      <div className={refusal.body}>
        <button type="button" className={refusal.back} aria-label={t('home.back')} onClick={onHome}>
          <Icon name="arrowBack" />
        </button>
        <div className={refusal.message}>
          <div className={refusal.illustration}>
            <img
              src={doubtingAtTrackEnd}
              alt={t('joinRefusal.illustration')}
              width={360}
              height={170}
            />
          </div>
          <h1 className={refusal.title}>{t(`sentGame.errors.${reason}.title`)}</h1>
          <p className={refusal.text}>{t(`sentGame.errors.${reason}.text`)}</p>
        </div>
        <button type="button" className={refusal.action} onClick={onHome}>
          {t('sentGame.home')}
        </button>
      </div>
    </div>
  );
}
