import type { SentGameDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './manage-sheet.module.css';

interface ManageSheetProps {
  readonly game: SentGameDto;
  /** The sender chose to take out that member, still to confirm. */
  readonly onTakeOut: (member: SentGameDto['members'][number]) => void;
  /** The sender chose to close it now, still to confirm. */
  readonly onCloseNow: () => void;
  readonly onClose: () => void;
}

/**
 * «Gestionar la partida», only for its sender while it is open: who is still missing, with how far
 * they got, to take each one out; and closing it now, for everyone.
 */
export function ManageSheet({ game, onTakeOut, onCloseNow, onClose }: ManageSheetProps) {
  const { t } = useTranslation();
  const missing = game.members.filter(
    ({ memberId, finished }) => !finished && memberId !== game.sender.memberId,
  );
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <Dialog.Title className={sheet.title}>{t('sentGame.manage.title')}</Dialog.Title>
          {missing.length > 0 && (
            <section aria-labelledby="manage-missing" className={styles.missing}>
              <span id="manage-missing" className={styles.label}>
                {t('sentGame.sent.missing')}
              </span>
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
