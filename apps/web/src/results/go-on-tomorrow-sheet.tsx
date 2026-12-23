import { type GameStateDto, SENT_GAME_DILEMMAS } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { Icon } from '../components/icon.tsx';
import sheet from '../components/sheet.module.css';
import { useRoomApi } from '../room/room-api-context.tsx';
import { codeOf } from '../screens/room-error.ts';
import { sentGameLink } from '../sent-game/sent-game-paths.ts';
import { deadlineTextOf, inviteOf, shareWithLink } from '../sent-game/share-sent-game.ts';
import { whenOf, whenPartsOf } from '../sent-game/when.ts';
import styles from './go-on-tomorrow-sheet.module.css';

/** The members of a game for tomorrow have a day to answer it. */
const DEADLINE_HOURS = 24;

interface GoOnTomorrowSheetProps {
  readonly roomId: string;
  readonly tomorrow: NonNullable<GameStateDto['gameForTomorrow']>;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/**
 * «Seguir mañana»: a sent game for everyone who has played in the room, with nothing to set up. It
 * says who it is for and when its result comes out, and sending it opens the share sheet of the
 * device; once a player has sent it, who did, until when to vote, and its link for any of its
 * members to share. Who joined the room later sees who plays it.
 */
export function GoOnTomorrowSheet({
  roomId,
  tomorrow,
  open,
  onOpenChange,
}: GoOnTomorrowSheetProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${styles.sheet}`}>
          <div className={sheet.top}>
            <Dialog.Title className={sheet.title}>{t('end.goOnTomorrow.title')}</Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                className={sheet.close}
                aria-label={t('end.goOnTomorrow.close')}
              >
                <Icon name="close" size={22} />
              </button>
            </Dialog.Close>
          </div>
          <GoOnTomorrow roomId={roomId} tomorrow={tomorrow} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** What the sheet says and does, on its own so each opening starts anew. */
function GoOnTomorrow({ roomId, tomorrow }: Pick<GoOnTomorrowSheetProps, 'roomId' | 'tomorrow'>) {
  const { t, i18n } = useTranslation();
  const api = useRoomApi();
  const [openedAt] = useState(() => new Date());
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const { members, missingMembers, adultsOnly, sent } = tomorrow;

  const share = async (game: {
    readonly sentGameId: string;
    readonly senderNickname: string;
    readonly deadlineAt: string;
  }) => {
    const parts = whenPartsOf(new Date(game.deadlineAt), new Date(), i18n.language);
    const shared = await shareWithLink(
      inviteOf(t, { sender: game.senderNickname, adultsOnly }, parts),
      sentGameLink(game.sentGameId),
    );
    if (shared === 'copied') setCopied(true);
    if (shared === 'dismissed' || shared === 'refused') return;
    // Only the analytics count it: nothing on the screen waits for it.
    void api.shareSentGame(game.sentGameId, 'invitation').catch(() => undefined);
  };
  const send = async () => {
    setSending(true);
    setError(undefined);
    try {
      await share(await api.goOnTomorrow(roomId, deadlineTextOf(DEADLINE_HOURS, t, i18n.language)));
    } catch (failure) {
      setError(codeOf(failure));
    } finally {
      setSending(false);
    }
  };

  const when = (at: Date) => whenOf(at, openedAt, t, i18n.language);
  let text;
  if (sent && !sent.inGame) {
    text = t('end.goOnTomorrow.sentWithoutYou', { sender: sent.senderNickname });
  } else if (sent) {
    text = t(sent.sentByYou ? 'end.goOnTomorrow.sentByYou' : 'end.goOnTomorrow.sentByOther', {
      sender: sent.senderNickname,
      when: when(new Date(sent.deadlineAt)),
    });
  } else if (missingMembers > 0) {
    text = t('end.goOnTomorrow.missing', { count: missingMembers });
  } else {
    text = t('end.goOnTomorrow.text', {
      dilemmas: SENT_GAME_DILEMMAS,
      when: when(new Date(openedAt.getTime() + DEADLINE_HOURS * 60 * 60 * 1000)),
    });
  }

  return (
    <>
      <Dialog.Description className={styles.text}>{text}</Dialog.Description>
      <ul className={styles.members} aria-label={t('end.goOnTomorrow.members')}>
        {members.map(({ nickname, avatar }) => (
          <li key={nickname} aria-label={nickname}>
            <Avatar avatar={avatar} name={nickname} />
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className={styles.error}>
          {t(`roomErrors.${error}`, { defaultValue: t('roomErrors.unknown') })}
        </p>
      )}
      {(!sent || sent.inGame) && (
        <button
          type="button"
          className={styles.action}
          disabled={sending || (!sent && missingMembers > 0)}
          onClick={() => void (sent ? share(sent) : send())}
        >
          <Icon name="iosShare" size={20} />
          {copied ? t('gameMenu.copied') : sent ? t('gameMenu.share') : t('end.goOnTomorrow.send')}
        </button>
      )}
    </>
  );
}
