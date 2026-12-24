import type { AvatarDto } from '@thelever-app/protocol';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { Avatar } from '../avatar/avatar.tsx';
import styles from './confirm-dialog.module.css';

interface ConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  /** What confirming does, and to whom: one paragraph, or several. */
  readonly text: string | readonly string[];
  /** The face of the person it is about, next to the title, if it is about one. */
  readonly avatar?: AvatarDto | undefined;
  /** What the dangerous action says. */
  readonly confirm: string;
  /** Does the action; the dialog stays open until whoever opened it closes it. */
  readonly onConfirm: () => void;
  /** What the way back says. */
  readonly cancel: string;
  /** The way back is the main answer, and what cannot be undone goes last. */
  readonly backFirst?: boolean;
  /** Something less drastic, offered between the way back and what cannot be undone. */
  readonly instead?: { readonly label: string; readonly onClick: () => void } | undefined;
  /** What else it shows between the text and the answers, as who it leaves out. */
  readonly children?: ReactNode;
}

/** A choice that changes things for others, confirmed in the middle of the screen under the danger stripe. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  avatar,
  confirm,
  onConfirm,
  cancel,
  backFirst = false,
  instead,
  children,
}: ConfirmDialogProps) {
  const heading = <Dialog.Title className={styles.title}>{title}</Dialog.Title>;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.dialog}>
          <div aria-hidden="true" className={styles.hazard} />
          {avatar ? (
            <div className={styles.heading}>
              <Avatar avatar={avatar} size="md" />
              {heading}
            </div>
          ) : (
            heading
          )}
          {typeof text === 'string' ? (
            <Dialog.Description className={styles.text}>{text}</Dialog.Description>
          ) : (
            <Dialog.Description asChild>
              <div className={styles.paragraphs}>
                {text.map((paragraph) => (
                  <p key={paragraph} className={styles.text}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </Dialog.Description>
          )}
          {children}
          <div className={styles.actions}>
            {!backFirst && (
              <button type="button" className={styles.main} onClick={onConfirm}>
                {confirm}
              </button>
            )}
            <Dialog.Close asChild>
              <button type="button" className={backFirst ? styles.main : styles.other}>
                {cancel}
              </button>
            </Dialog.Close>
            {instead && (
              <button type="button" className={styles.other} onClick={instead.onClick}>
                {instead.label}
              </button>
            )}
            {backFirst && (
              <button
                type="button"
                className={instead ? styles.last : styles.other}
                onClick={onConfirm}
              >
                {confirm}
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
