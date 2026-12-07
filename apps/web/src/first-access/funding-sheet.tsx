import { Dialog } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { Icon } from '../components/icon.tsx';
import sheet from '../components/sheet.module.css';
import { FundingPoints } from './funding-points.tsx';

interface FundingSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** How TheLever is funded, from the game consent. */
export function FundingSheet({ open, onOpenChange }: FundingSheetProps) {
  const { t } = useTranslation();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={sheet.overlay} />
        <Dialog.Content className={`${sheet.sheet} ${sheet.roomy}`} aria-describedby={undefined}>
          <div aria-hidden="true" className={sheet.handle} />
          <div className={sheet.top}>
            <Dialog.Title className={sheet.title}>{t('firstAccess.funding.title')}</Dialog.Title>
            <Dialog.Close className={sheet.close} aria-label={t('firstAccess.funding.close')}>
              <Icon name="close" />
            </Dialog.Close>
          </div>
          <div className={sheet.content} tabIndex={0}>
            <FundingPoints />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
