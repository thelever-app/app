import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { Icon } from '../components/icon.tsx';
import sheet from '../lobby/sheet.module.css';
import styles from './my-dilemmas.module.css';

interface AskSheetProps {
  readonly title: string;
  /** What doing it means, before the answers. */
  readonly children: ReactNode;
  readonly confirm: string;
  /** What the button says while the room server does it; nothing while it is not asked. */
  readonly busy?: string | undefined;
  /** Why it could not be done. */
  readonly failed?: string | undefined;
  /** Does it; the sheet stays open until whoever opened it closes it. */
  readonly onConfirm: () => void;
  readonly cancel: string;
  readonly onClose: () => void;
}

/** Something about a dilemma the player confirms once they know what it means, in a sheet. */
export function AskSheet({
  title,
  children,
  confirm,
  busy,
  failed,
  onConfirm,
  cancel,
  onClose,
}: AskSheetProps) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={styles.ask} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <Dialog.Title className={sheet.title}>{title}</Dialog.Title>
          {children}
          {failed && (
            <p role="alert" className={styles.status} data-tone="alert">
              <Icon name="info" size={20} />
              {failed}
            </p>
          )}
          <button
            type="button"
            className={styles.askConfirm}
            disabled={busy !== undefined}
            onClick={onConfirm}
          >
            {busy !== undefined && (
              <span className={styles.spin}>
                <Icon name="progressActivity" size={20} />
              </span>
            )}
            {busy ?? confirm}
          </button>
          <Dialog.Close asChild>
            <button type="button" className={sheet.secondary}>
              {cancel}
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
