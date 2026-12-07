import { AlertDialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../avatar/avatar.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './request-to-come-back-sheet.module.css';
import { useRoom } from './room-provider.tsx';

/**
 * For the host, in the lobby and on any screen of the game: whoever was expelled and asks to come
 * back, one after another, until the host lets them in or says no.
 */
export function RequestToComeBackSheet() {
  const { t } = useTranslation();
  const { lobby, game, send, rejection } = useRoom();
  const [request] = (lobby ?? game)?.requestsToComeBack ?? [];
  if (!request) return null;
  const answer = (letIn: boolean) =>
    send({ type: 'answer-request-to-come-back', playerId: request.playerId, letIn });

  return (
    <AlertDialog.Root open key={request.playerId}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={sheet.overlay} />
        <AlertDialog.Content className={`${sheet.sheet} ${sheet.roomy}`}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={styles.heading}>
            <Avatar avatar={request.avatar} size="md" />
            <AlertDialog.Title className={sheet.title}>
              {t('requestToComeBack.title', { name: request.nickname })}
            </AlertDialog.Title>
          </div>
          <AlertDialog.Description className={styles.text}>
            {t(lobby ? 'requestToComeBack.inLobby' : 'requestToComeBack.inGame', {
              name: request.nickname,
            })}
          </AlertDialog.Description>
          <AlertDialog.Action className={sheet.primary} onClick={() => answer(true)}>
            {t('requestToComeBack.letIn')}
          </AlertDialog.Action>
          <AlertDialog.Cancel className={sheet.secondary} onClick={() => answer(false)}>
            {t('requestToComeBack.refuse')}
          </AlertDialog.Cancel>
          {/* As when someone took the last place: the host may still say no. */}
          {rejection?.command === 'answer-request-to-come-back' && (
            <p role="alert" className={sheet.hint}>
              {t(`roomErrors.${rejection.code}`, { defaultValue: t('roomErrors.unknown') })}
            </p>
          )}
          <p className={sheet.hint}>{t('requestToComeBack.note')}</p>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
