import type { SentGameDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import { Icon } from '../components/icon.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './manage-sheet.module.css';

type Member = SentGameDto['members'][number];

interface ManageSheetProps {
  readonly game: SentGameDto;
  /** The sender chose to take out that member, still to confirm. */
  readonly onTakeOut: (member: Member) => void;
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

/**
 * «Gestionar la partida», only for its sender while it is open: who is still missing, with how far
 * they got, to take each one out; and closing it now, for everyone.
 */
export function ManageSheet({ game, onTakeOut, onCloseNow, onClose }: ManageSheetProps) {
  const { t } = useTranslation();
  const missing = waitedFor(game);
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
            <section aria-labelledby="manage-missing" className={styles.missing}>
              <h2 id="manage-missing" className={styles.label}>
                {t('sentGame.sent.missing', { count: missing.length })}
              </h2>
              <ul className={styles.members}>
                {missing.map((member) => (
                  <li key={member.memberId} className={styles.member}>
                    <Avatar avatar={member.avatar} size="md" />
                    <span className={styles.text}>
                      <span className={styles.nickname}>{member.nickname}</span>
                      <span className={styles.detail}>
                        {!member.claimed
                          ? t('sentGame.manage.notOpened')
                          : t('sentGame.manage.progress', {
                              done: game.dilemmaCount - (member.dilemmasLeft ?? game.dilemmaCount),
                              total: game.dilemmaCount,
                            })}
                      </span>
                    </span>
                    <button
                      type="button"
                      className={styles.takeOut}
                      aria-label={t('sentGame.manage.takeOutLabel', { nickname: member.nickname })}
                      onClick={() => onTakeOut(member)}
                    >
                      {t('sentGame.manage.takeOut')}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className={styles.note}>{t('sentGame.manage.closeNowNote')}</p>
          <button type="button" className={sheet.dark} onClick={onCloseNow}>
            {t('sentGame.manage.closeNow')}
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** «¿Sacar a Luis de la partida?», with their face: the sender confirms before taking them out. */
export function TakeOutDialog({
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
      title={t('sentGame.takeOut.title', { nickname })}
      text={t('sentGame.takeOut.text')}
      avatar={member.avatar}
      confirm={t('sentGame.takeOut.confirm', { nickname })}
      onConfirm={() => {
        onConfirm();
        onClose();
      }}
      cancel={t('sentGame.takeOut.cancel')}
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
      onConfirm={() => {
        onConfirm();
        onClose();
      }}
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
