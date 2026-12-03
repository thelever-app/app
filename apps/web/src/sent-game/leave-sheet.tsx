import { Dialog } from 'radix-ui';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './leave-sheet.module.css';

/** What the member of a sent game is about to do, and how the sheet says it. */
export type Leaving =
  | { readonly kind: 'let-go'; readonly nickname: string }
  | { readonly kind: 'sit-out' }
  | { readonly kind: 'take-out'; readonly nickname: string }
  | { readonly kind: 'close-now' };

interface LeaveSheetProps {
  readonly leaving: Leaving;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
}

/**
 * The member confirms before letting go of their nickname, «¿No eres Luis?», or before sitting out,
 * «¿No vas a jugar?»; the sender, before taking someone out or closing it now.
 */
export function LeaveSheet({ leaving, onConfirm, onClose }: LeaveSheetProps) {
  const { t } = useTranslation();
  const texts = textsOf(leaving, t);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={styles.heading}>
            {texts.icon && (
              <span aria-hidden="true" className={styles.icon}>
                <Icon name={texts.icon} size={26} />
              </span>
            )}
            <Dialog.Title className={sheet.title}>{texts.title}</Dialog.Title>
          </div>
          <Dialog.Description className={styles.text}>{texts.text}</Dialog.Description>
          <button
            type="button"
            className={sheet.dark}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {texts.confirm}
          </button>
          <Dialog.Close className={sheet.secondary}>{texts.cancel}</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface LeaveTexts {
  /** None for what the sender confirms, which the design shows with its title alone. */
  readonly icon: 'personOff' | 'doNotDisturbOn' | undefined;
  readonly title: string;
  readonly text: string;
  readonly confirm: string;
  readonly cancel: string;
}

function textsOf(leaving: Leaving, t: TFunction): LeaveTexts {
  switch (leaving.kind) {
    case 'let-go':
      return {
        icon: 'personOff',
        title: t('sentGame.letGo.title', { nickname: leaving.nickname }),
        text: t('sentGame.letGo.text', { nickname: leaving.nickname }),
        confirm: t('sentGame.letGo.confirm'),
        cancel: t('sentGame.letGo.cancel'),
      };
    case 'sit-out':
      return {
        icon: 'doNotDisturbOn',
        title: t('sentGame.sitOut.title'),
        text: t('sentGame.sitOut.text'),
        confirm: t('sentGame.sitOut.confirm'),
        cancel: t('sentGame.sitOut.cancel'),
      };
    case 'take-out':
      return {
        icon: undefined,
        title: t('sentGame.takeOut.title', { nickname: leaving.nickname }),
        text: t('sentGame.takeOut.text'),
        confirm: t('sentGame.takeOut.confirm', { nickname: leaving.nickname }),
        cancel: t('sentGame.takeOut.cancel'),
      };
    case 'close-now':
      return {
        icon: undefined,
        title: t('sentGame.closeNow.title'),
        text: t('sentGame.closeNow.text'),
        confirm: t('sentGame.closeNow.confirm'),
        cancel: t('sentGame.closeNow.cancel'),
      };
  }
}
