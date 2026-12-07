import { useTranslation } from 'react-i18next';
import { ConfirmDialog } from '../components/confirm-dialog.tsx';

interface RestartGameDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onRestart: () => void;
}

/** «¿Reiniciar la partida?»: the host confirms they take everyone back to the lobby. */
export function RestartGameDialog({ open, onOpenChange, onRestart }: RestartGameDialogProps) {
  const { t } = useTranslation();
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('restartGame.title')}
      text={t('restartGame.body')}
      confirm={t('restartGame.restart')}
      onConfirm={() => {
        onRestart();
        onOpenChange(false);
      }}
      cancel={t('restartGame.keepPlaying')}
    />
  );
}
