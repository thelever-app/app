import type { GameStateDto } from '@thelever-app/protocol';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';
import styles from './reveal-early-dialog.module.css';

interface RevealEarlyDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** How many have not answered the dilemma of the round, whom the reveal will not wait for. */
  readonly pendingCount: number;
  /** Who they are, in a nominal room; an anonymous room never tells. */
  readonly pending: readonly GameStateDto['players'][number][] | undefined;
  readonly onReveal: () => void;
}

/** «¿Revelar el dilema ya?»: the player confirms they will not wait for those who have not answered it. */
export function RevealEarlyDialog({
  open,
  onOpenChange,
  pendingCount,
  pending,
  onReveal,
}: RevealEarlyDialogProps) {
  const { t, i18n } = useTranslation();
  const names = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
    (pending ?? []).map(({ nickname }) => nickname),
  );

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('revealEarly.title')}
      text={t('revealEarly.body', { count: pendingCount })}
      confirm={t('revealEarly.reveal')}
      onConfirm={onReveal}
      cancel={t('revealEarly.wait')}
    >
      {pending && pending.length > 0 && (
        <div className={styles.who}>
          <span className={styles.avatars}>
            {pending.map((player) => (
              <Avatar
                key={player.playerId}
                avatar={player.avatar}
                size="xs"
                dimmed={!player.connected}
                name={player.nickname}
              />
            ))}
          </span>
          <span className={styles.names}>{names}</span>
        </div>
      )}
    </ConfirmDialog>
  );
}
