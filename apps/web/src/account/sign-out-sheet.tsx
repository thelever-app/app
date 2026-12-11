import { Dialog } from 'radix-ui';
import { useActionState } from 'react';
import { useTranslation } from 'react-i18next';
import { InlineAlert } from '../components/screen-note.tsx';
import sheet from '../components/sheet.module.css';
import settings from '../settings/settings.module.css';
import { useAccount } from './account-context.tsx';

interface SignOutSheetProps {
  readonly onClose: () => void;
}

/**
 * «¿Cerrar sesión?»: confirmed, the device goes on as someone new, which keeps the age and the
 * consents, and forgets the history and the dilemmas of the account.
 */
export function SignOutSheet({ onClose }: SignOutSheetProps) {
  const { t } = useTranslation();
  const { session, changed } = useAccount();
  const [failed, confirm, pending] = useActionState(async () => {
    try {
      await session.signOut();
      changed();
      onClose();
      return false;
    } catch {
      // It may have stopped after the device signed out: what the screens show is read again.
      changed();
      return true;
    }
  }, false);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={sheet.sheet} aria-describedby={undefined}>
          <form action={confirm} className={settings.sheetForm}>
            <div aria-hidden="true" className={sheet.handle} />
            <Dialog.Title className={sheet.title}>{t('account.signOut.title')}</Dialog.Title>
            <div className={sheet.footer}>
              {failed && <InlineAlert>{t('roomErrors.unknown')}</InlineAlert>}
              <button type="submit" className={settings.dark} disabled={pending}>
                {t('account.signOut.confirm')}
              </button>
              <Dialog.Close className={sheet.secondary}>{t('account.signOut.cancel')}</Dialog.Close>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
