import type { SentGameDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { Icon } from '../components/icon.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './manage-sheet.module.css';

type Member = SentGameDto['members'][number];

interface ManageSheetProps {
  readonly game: SentGameDto;
  /** What the sender asked for is on its way: meanwhile, nothing else can be asked for. */
  readonly busy: boolean;
  readonly onStopWaiting: (member: Member) => void;
  readonly onWaitAgain: (member: Member) => void;
  /** The sender chose to delete it, still to confirm. */
  readonly onDelete: () => void;
  /** The sender chose to close it now, still to confirm. */
  readonly onCloseNow: () => void;
  readonly onClose: () => void;
}

/** Who the sender still waits for: those who have not finished, but the sender. */
export function waitedFor(game: SentGameDto): Member[] {
  return game.members.filter(
    ({ memberId, finished }) => !finished && memberId !== game.sender.memberId,
  );
}

/** Whether the group only waits for that member: without them, the game closes. */
export function isLastMissing(game: SentGameDto, { memberId }: Pick<Member, 'memberId'>): boolean {
  return game.members.every((member) => member.finished || member.memberId === memberId);
}

/**
 * «Gestionar la partida», only for its sender while it is open: who is still missing, with how far
 * they got, to stop waiting for each one; who does not play, to wait again for those the sender had
 * stopped waiting for; and, while nobody else has answered, deleting it, or then closing it now,
 * for everyone.
 */
export function ManageSheet({
  game,
  busy,
  onStopWaiting,
  onWaitAgain,
  onDelete,
  onCloseNow,
  onClose,
}: ManageSheetProps) {
  const { t } = useTranslation();
  const missing = waitedFor(game);
  const out = game.members.filter(
    ({ memberId, sittingOut }) => sittingOut && memberId !== game.sender.memberId,
  );
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <Dialog.Title className={sheet.title}>{t('sentGame.manage.title')}</Dialog.Title>
            <Dialog.Close className={sheet.close} aria-label={t('sentGame.manage.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          {missing.length > 0 && (
            <Group heading={t('sentGame.sent.missing', { count: missing.length })}>
              {missing.map((member) => (
                <Row
                  key={member.memberId}
                  member={member}
                  detail={
                    !member.claimed
                      ? t('sentGame.manage.notOpened')
                      : t('sentGame.manage.progress', {
                          done: game.dilemmaCount - (member.dilemmasLeft ?? game.dilemmaCount),
                          total: game.dilemmaCount,
                        })
                  }
                  action={{
                    text: t('sentGame.manage.stopWaiting'),
                    label: t('sentGame.manage.stopWaitingLabel', { nickname: member.nickname }),
                    disabled: busy,
                    onClick: () => onStopWaiting(member),
                  }}
                />
              ))}
            </Group>
          )}
          {out.length > 0 && (
            <Group heading={t('sentGame.sent.out', { count: out.length })}>
              {out.map((member) => (
                <Row
                  key={member.memberId}
                  member={member}
                  dimmed
                  detail={t('sentGame.manage.canPlayAgain')}
                  action={
                    // Whoever said they will not play comes back on their own.
                    member.stoppedWaiting
                      ? {
                          text: t('sentGame.manage.waitAgain'),
                          label: t('sentGame.manage.waitAgainLabel', { nickname: member.nickname }),
                          disabled: busy,
                          onClick: () => onWaitAgain(member),
                        }
                      : undefined
                  }
                />
              ))}
            </Group>
          )}
          {game.canDelete ? (
            <>
              <p className={styles.note}>{t('sentGame.manage.deleteNote')}</p>
              <button type="button" className={sheet.secondary} disabled={busy} onClick={onDelete}>
                {t('sentGame.manage.delete')}
              </button>
            </>
          ) : (
            <>
              <p className={styles.note}>{t('sentGame.manage.closeNowNote')}</p>
              <button type="button" className={sheet.dark} disabled={busy} onClick={onCloseNow}>
                {t('sentGame.manage.closeNow')}
              </button>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The members the sheet tells apart, under what they have in common. */
function Group({ heading, children }: { readonly heading: string; readonly children: ReactNode }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={styles.group}>
      <h2 id={headingId} className={styles.label}>
        {heading}
      </h2>
      <ul className={styles.members}>{children}</ul>
    </section>
  );
}

/** A member with where they stand and what the sender can do about them, if anything. */
function Row({
  member,
  detail,
  dimmed = false,
  action,
}: {
  readonly member: Member;
  readonly detail: string;
  readonly dimmed?: boolean;
  readonly action:
    | {
        readonly text: string;
        /** What it says to assistive technology, with whom it is about. */
        readonly label: string;
        readonly disabled: boolean;
        readonly onClick: () => void;
      }
    | undefined;
}) {
  return (
    <li className={styles.member}>
      <Avatar avatar={member.avatar} size="md" dimmed={dimmed} />
      <span className={styles.text}>
        <span className={styles.nickname}>{member.nickname}</span>
        <span className={styles.detail}>{detail}</span>
      </span>
      {action && (
        <button
          type="button"
          className={styles.action}
          aria-label={action.label}
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {action.text}
        </button>
      )}
    </li>
  );
}

/**
 * «¿Dejar de esperar a Marta?», with their face: only for the last one missing, since without them
 * the game closes.
 */
export function StopWaitingDialog({
  member,
  onConfirm,
  onClose,
}: {
  readonly member: Pick<Member, 'nickname' | 'avatar'>;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  const { nickname } = member;
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('sentGame.stopWaiting.title', { nickname })}
      text={t('sentGame.stopWaiting.text', { nickname })}
      avatar={member.avatar}
      confirm={t('sentGame.closeNow.confirm')}
      onConfirm={onConfirm}
      cancel={t('sentGame.closeNow.cancel')}
    />
  );
}

/** «¿Eliminar la partida?», which cannot be undone: the way back is the main answer. */
export function DeleteGameDialog({
  onConfirm,
  onClose,
}: {
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('sentGame.delete.title')}
      text={t('sentGame.delete.text')}
      confirm={t('sentGame.manage.delete')}
      onConfirm={onConfirm}
      cancel={t('sentGame.closeNow.cancel')}
      backFirst
    />
  );
}

/** «¿Cerrar la partida ya?», with whom it stops waiting for: the sender confirms before closing it. */
export function CloseNowDialog({
  game,
  onConfirm,
  onClose,
}: {
  readonly game: SentGameDto;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const missing = waitedFor(game);
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
    missing.map(({ nickname }) => nickname),
  );
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('sentGame.closeNow.title')}
      text={t('sentGame.closeNow.text')}
      confirm={t('sentGame.closeNow.confirm')}
      onConfirm={onConfirm}
      cancel={t('sentGame.closeNow.cancel')}
    >
      {missing.length > 0 && (
        <div className={styles.who}>
          <span className={styles.avatars}>
            {missing.map((member) => (
              <Avatar
                key={member.memberId}
                avatar={member.avatar}
                size="xs"
                name={member.nickname}
              />
            ))}
          </span>
          <span className={styles.names}>{names}</span>
        </div>
      )}
    </ConfirmDialog>
  );
}
